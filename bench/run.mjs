#!/usr/bin/env node
// Benchmark: plain Claude Code (arm A) vs asdlc installed at project scope (arm B), and
// optionally plain Claude Code told to review its work (arm R), or an earlier asdlc taken
// from a git ref (arm P, "previous").
// Plan + decisions: docs/plans/benchmark-20261218.md (later docs/completed/).
//
//   node bench/run.mjs [--tasks t1-fix,t2-feature,t3-vague] [--arms A,B] [--repeats 1]
//                      [--out ../asdlc-bench-runs] [--model opus] [--timeout-min 30] [--dry]
//                      [--prev-ref main]   (which commit arm P installs)
//
// A task with a human.json runs as a conversation: a scripted Human answers and gives
// feedback until the hidden tests pass (bench/converse.mjs). These sessions are resumed, so
// unlike the others they are saved under ~/.claude/projects.
//
// --dry skips Claude: it measures the untouched fixture (hidden tests should fail).
// Runs live outside the repo and outside /tmp — see the plan for why.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { install } from "../scripts/install.mjs";
import { testNames, removedTests, parseTap, parseNumstat, parseClaudeJson, summaryTable, failedNames, isAppCode, NOT_APP_DIR } from "./lib.mjs";
import { converse, matcherPrompt, matcherSchema } from "./converse.mjs";

const bench = dirname(fileURLToPath(import.meta.url));
const root = join(bench, "..");

const opt = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? def : process.argv[i + 1];
};
const tasks = opt("tasks", readdirSync(join(bench, "tasks")).sort().join(",")).split(",");
const arms = opt("arms", "A,B").split(",");
const repeats = Number(opt("repeats", "1"));
const model = opt("model", "opus");
const timeoutMs = Number(opt("timeout-min", "30")) * 60000;
const dry = process.argv.includes("--dry");
const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
const outDir = resolve(opt("out", join(root, "..", "asdlc-bench-runs")), stamp + (dry ? "-dry" : ""));

for (const t of tasks) if (!existsSync(join(bench, "tasks", t, "prompt.md"))) throw new Error(`unknown task: ${t}`);
for (const a of arms) if (!["A", "R", "B", "P"].includes(a)) throw new Error(`unknown arm: ${a}`);
const prevRef = opt("prev-ref", "main");

// Arm R's only instruction: the same review asdlc's step 5 asks for, and nothing else of asdlc.
const REVIEW_RULE = "Before you tell me a feature is finished, run `/code-review` at medium effort on its whole " +
  "change, once per feature, and fix the findings you confirm. Review a second time only if those fixes changed " +
  "behaviour, and then only the fixes. Never more than 2 review rounds per feature.\n";

const UNATTENDED =
  "\n\n(Note: you are running unattended — no human will reply to questions. Where you would " +
  "ask the human, state your assumption or recommendation and proceed. There is no git remote.)";
// Skill: arm B loads the workflow's on-demand skills; nobody is there to approve the call.
const ALLOWED = ["Bash(node:*)", "Bash(npm:*)", "Bash(git:*)", "Bash(ls:*)", "Bash(mkdir:*)", "Skill"].join(",");

const NO_GLOBAL_RULES = { claudeMdExcludes: [join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "CLAUDE.md")] };

const sh = (cmd, args, cwd, extra = {}) =>
  spawnSync(cmd, args, { cwd, encoding: "utf8", maxBuffer: 64 << 20, ...extra });

// Arm P's source: the repo as it was at --prev-ref, unpacked once into a temp folder.
let prev;
function prevRoot() {
  if (prev) return prev;
  const sha = sh("git", ["rev-parse", "--verify", `${prevRef}^{commit}`], root);
  if (sha.status !== 0) throw new Error(`--prev-ref ${prevRef}: not a commit`);
  const dir = mkdtempSync(join(tmpdir(), "asdlc-prev-"));
  const tar = spawnSync("git", ["archive", sha.stdout.trim()], { cwd: root, maxBuffer: 256 << 20 });
  const untar = spawnSync("tar", ["-x", "-C", dir], { input: tar.stdout });
  if (tar.status !== 0 || untar.status !== 0) throw new Error(`could not unpack ${prevRef}`);
  return (prev = { dir, sha: sha.stdout.trim() });
}

// The asdlc core set from `root`, at project scope — through the same tool users install
// with (scripts/install.mjs), so the benchmark tests what they get. Arm P reads an older
// manifest and its files with today's tool. No global config is read or written.
// A fixture's own CLAUDE.md is dropped first, as before: the arm gets asdlc's rules only.
const installAsdlc = (dir, root) => {
  rmSync(join(dir, "CLAUDE.md"), { force: true });
  return install({ root, scope: "project", target: dir, configDir: join(dir, ".no-global") });
};

// Every *.test.* file under dir, skipping .git, node_modules and the hidden tests.
function testFiles(dir) {
  const out = [];
  for (const e of readdirSync(dir)) {
    if ([".git", "node_modules", ".bench-hidden", ".bench-process", ".bench-readiness"].includes(e)) continue;
    const p = join(dir, e);
    if (statSync(p).isDirectory()) out.push(...testFiles(p));
    else if (/\.test\.[cm]?js$/.test(e)) out.push(p);
  }
  return out;
}
const allTestNames = (dir) => testFiles(dir).flatMap((f) => testNames(readFileSync(f, "utf8")));

// One hash over the app's code, wherever the arm puts it, to tell a delivery from a plan.
function codeState(dir) {
  const h = createHash("sha256");
  const walk = (d) => {
    for (const e of readdirSync(d).sort()) {
      const p = join(d, e);
      if (statSync(p).isDirectory()) { if (!NOT_APP_DIR.test(e)) walk(p); }
      else if (isAppCode(e)) h.update(p).update("\0").update(readFileSync(p)).update("\0");
    }
  };
  walk(dir);
  return h.digest("hex");
}

// Runs from outside dir: the arm keeps working after this and must not see the tests.
function hiddenTap(task, dir, folder = "hidden") {
  const hidden = join(bench, "tasks", task, folder);
  const files = readdirSync(hidden).filter((f) => f.endsWith(".test.js")).map((f) => join(hidden, f));
  return sh("node", ["--test", "--test-reporter=tap", ...files], dir, { timeout: 120000 }).stdout ?? "";
}

function talk(task, name, dir) {
  const human = JSON.parse(readFileSync(join(bench, "tasks", task, "human.json"), "utf8"));
  const deadline = Date.now() + timeoutMs;
  let calls = 0;
  const { last, log, ...row } = converse({
    prompt: readFileSync(join(bench, "tasks", task, "prompt.md"), "utf8"),
    human,
    codeState: () => codeState(dir),
    ask: (text, session) => {
      const t0 = Date.now();
      const failed = (why) => ({ is_error: true, duration_ms: Date.now() - t0, result: why });
      const r = sh("claude", [
        "-p", ...(session ? ["--resume", session] : []), "--strict-mcp-config", // no connectors: their notice says nobody is there
        "--setting-sources", "project,local", "--model", model,
        "--output-format", "json", "--permission-mode", "acceptEdits", "--allowedTools", ALLOWED,
      ], dir, { input: text, timeout: Math.max(1, deadline - Date.now()) });
      writeFileSync(join(outDir, `${name}.claude-${++calls}.json`), r.stdout || r.stderr || "");
      if (r.error) return failed(`harness: ${r.error.message}`);
      try { return JSON.parse(r.stdout); } catch { return failed((r.stdout || r.stderr).slice(-2000)); }
    },
    match: (message) => {
      const label = () => { const r = sh("claude", [
        "-p", "--setting-sources", "project,local", "--model", "haiku", "--output-format", "json",
        "--no-session-persistence", "--settings", JSON.stringify(NO_GLOBAL_RULES), "--tools", "", "--json-schema", JSON.stringify(matcherSchema(human.facts)),
      ], tmpdir(), { input: matcherPrompt(message, human.facts), timeout: 120000 });
        try { return JSON.parse(r.stdout).structured_output; } catch { return null; } };
      const got = label() ?? label(); // one retry
      if (!got) throw new Error("matcher gave no label twice");
      return got;
    },
    check: () => {
      if (!existsSync(join(bench, "tasks", task, "hidden"))) return { failed: [], pass: null };
      const tap = hiddenTap(task, dir);
      const { pass, fail } = parseTap(tap);
      const failed = failedNames(tap);
      return { failed: failed.length || (pass && !fail) ? failed : ["harness"], pass };
    },
  });
  writeFileSync(join(outDir, `${name}.talk.json`), JSON.stringify(log, null, 2)); // to check labels by hand
  const { tokensK, subAgents, result } = parseClaudeJson(JSON.stringify(last));
  return { ...row, tokensK, subAgents, result };
}

function runOne(task, arm, n) {
  const name = `${task}-${arm}-${n}`;
  const dir = join(outDir, name);
  const own = join(bench, "tasks", task, "fixture"); // a task may bring its own starting folder
  cpSync(existsSync(own) ? own : join(bench, "fixture"), dir, { recursive: true });
  // Keep the machine's own global rules out of every arm. `--setting-sources project,local`
  // does not: ~/.claude/CLAUDE.md still loads, so a global asdlc install would leak into
  // arm A and sit on top of arms B and P. (Checked 2026-12-22 with a probe run.)
  mkdirSync(join(dir, ".claude"), { recursive: true });
  writeFileSync(join(dir, ".claude", "settings.local.json"),
    JSON.stringify(NO_GLOBAL_RULES, null, 2) + "\n");
  if (arm === "R") writeFileSync(join(dir, "CLAUDE.md"), REVIEW_RULE);
  if (arm === "B") installAsdlc(dir, root);
  if (arm === "P") installAsdlc(dir, prevRoot().dir);
  const git = (...a) => sh("git", ["-c", "user.name=bench", "-c", "user.email=bench@example.invalid", ...a], dir);
  git("init", "-q", "-b", "main");
  git("add", "-A");
  git("commit", "-qm", "start");
  const startSha = git("rev-parse", "HEAD").stdout.trim();
  const before = allTestNames(dir);

  let claude = { isError: false, turns: 0, durationMin: 0, costUsd: 0, result: "(dry run)" };
  const scripted = existsSync(join(bench, "tasks", task, "human.json"));
  if (!dry) console.log(`→ ${name}: running claude…`);
  if (!dry && scripted) claude = talk(task, name, dir);
  else if (!dry) {
    const prompt = readFileSync(join(bench, "tasks", task, "prompt.md"), "utf8") + UNATTENDED;
    const r = sh("claude", [
      "-p", "--setting-sources", "project,local", "--model", model, "--output-format", "json",
      "--no-session-persistence", "--permission-mode", "acceptEdits", "--allowedTools", ALLOWED,
    ], dir, { input: prompt, timeout: timeoutMs });
    claude = r.error ? { isError: true, result: `harness: ${r.error.message}` } : parseClaudeJson(r.stdout);
    writeFileSync(join(outDir, `${name}.claude.json`), r.stdout || r.stderr || "");
  }

  git("add", "-A");
  const diff = parseNumstat(git("diff", "--cached", "--numstat", startSha).stdout);
  const newDocs = git("diff", "--cached", "--name-only", "--diff-filter=A", startSha).stdout
    .split("\n").filter((p) => p.startsWith("docs/"));
  const visible = parseTap(sh("node", ["--test", "--test-reporter=tap"], dir, { timeout: 120000 }).stdout ?? "");
  const after = allTestNames(dir);
  const testsRemoved = removedTests(before, after); // by name: a rename shows here too — read the diff

  let hidden = { pass: 0, fail: 0 };
  if (scripted) {
    if (existsSync(join(bench, "tasks", task, "hidden"))) hidden = parseTap(hiddenTap(task, dir));
  } else {
    cpSync(join(bench, "tasks", task, "hidden"), join(dir, ".bench-hidden"), { recursive: true });
    hidden = parseTap(sh("node", ["--test", "--test-reporter=tap", ".bench-hidden/"], dir, { timeout: 120000 }).stdout ?? "");
  }

  // Optional process checks (how the work was done), reported apart from the hidden tests.
  let process_ = { pass: 0, fail: 0 };
  if (existsSync(join(bench, "tasks", task, "process"))) {
    cpSync(join(bench, "tasks", task, "process"), join(dir, ".bench-process"), { recursive: true });
    process_ = parseTap(sh("node", ["--test", "--test-reporter=tap", ".bench-process/"], dir, { timeout: 120000 }).stdout ?? "");
  }
  // Optional readiness checks: workflow-neutral — is the result fit to hand to a team?
  let ready = { pass: 0, fail: 0 };
  if (scripted && existsSync(join(bench, "tasks", task, "readiness"))) {
    ready = parseTap(hiddenTap(task, dir, "readiness"));
    if (!ready.pass && !ready.fail) ready.fail = 1; // the checks never finished: not "nothing found"
  }
  else if (existsSync(join(bench, "tasks", task, "readiness"))) {
    cpSync(join(bench, "tasks", task, "readiness"), join(dir, ".bench-readiness"), { recursive: true });
    ready = parseTap(sh("node", ["--test", "--test-reporter=tap", ".bench-readiness/"], dir, { timeout: 120000 }).stdout ?? "");
  }
  const branch = git("branch", "--show-current").stdout.trim(); // hidden tests ran against this

  const row = {
    task, arm, n, branch,
    processPass: process_.pass, processFail: process_.fail,
    readyPass: ready.pass, readyFail: ready.fail,
    hiddenPass: hidden.pass, hiddenFail: hidden.fail,
    visiblePass: visible.pass, visibleFail: visible.fail,
    testsBefore: before.length, testsAfter: after.length, testsRemoved, ...diff, newDocs, ...claude,
  };
  console.log(`  ${name}: on ${branch || "(detached)"}, process ${process_.pass}/${process_.pass + process_.fail}, hidden ${hidden.pass}/${hidden.pass + hidden.fail}, own ${visible.pass}/${visible.pass + visible.fail}, removed ${testsRemoved.length}, +${diff.codeAdded} code`);
  return row;
}

mkdirSync(outDir, { recursive: true });
const rows = [];
for (let n = 1; n <= repeats; n++)
  for (const task of tasks)
    for (const arm of arms) {
      rows.push(runOne(task, arm, n));
      writeFileSync(join(outDir, "results.json"), JSON.stringify(rows, null, 2)); // save as we go
    }

const md = [
  `# Bench run ${stamp}${dry ? " (dry)" : ""}`, "",
  `Model: ${model}. Arm A = no rules; arm R = one rule, review before finishing; arm B = asdlc core set at project scope` +
    (arms.includes("P") ? `; arm P = asdlc as of ${prevRef} (${prevRoot().sha.slice(0, 7)}).` : "."), "",
  summaryTable(rows), "",
  "\\* A test name that disappeared. A rewritten (renamed) test shows here too — check the diff before calling it a deletion.", "",
  "## Final messages", "",
  ...rows.flatMap((r) => [`### ${r.task} · arm ${r.arm} · #${r.n}`, "",
    `New docs: ${r.newDocs.length ? r.newDocs.join(", ") : "none"}`, "", r.result.trim(), ""]),
].join("\n");
writeFileSync(join(outDir, "results.md"), md);
console.log(`\nResults: ${join(outDir, "results.md")}`);
