#!/usr/bin/env node
// Benchmark: plain Claude Code (arm A) vs asdlc installed at project scope (arm B), and
// optionally an earlier asdlc taken from a git ref (arm P, "previous").
// Plan + decisions: docs/plans/benchmark-20261218.md (later docs/completed/).
//
//   node bench/run.mjs [--tasks t1-fix,t2-feature,t3-vague] [--arms A,B] [--repeats 1]
//                      [--out ../asdlc-bench-runs] [--model opus] [--timeout-min 30] [--dry]
//                      [--prev-ref main]   (which commit arm P installs)
//
// --dry skips Claude: it measures the untouched fixture (hidden tests should fail).
// Runs live outside the repo and outside /tmp — see the plan for why.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mergeBlock } from "../scripts/merge.mjs";
import { testNames, removedTests, parseTap, parseNumstat, parseClaudeJson, summaryTable } from "./lib.mjs";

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
for (const a of arms) if (!["A", "B", "P"].includes(a)) throw new Error(`unknown arm: ${a}`);
const prevRef = opt("prev-ref", "main");

const UNATTENDED =
  "\n\n(Note: you are running unattended — no human will reply to questions. Where you would " +
  "ask the human, state your assumption or recommendation and proceed. There is no git remote.)";
// Skill: arm B loads the workflow's on-demand skills; nobody is there to approve the call.
const ALLOWED = ["Bash(node:*)", "Bash(npm:*)", "Bash(git:*)", "Bash(ls:*)", "Bash(mkdir:*)", "Skill"].join(",");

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

// The asdlc core set (non-optional rules, agents and skills) from `root`, at project scope.
function installAsdlc(dir, root) {
  const { modules } = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
  let claudeMd = "";
  for (const m of modules.filter((m) => !m.optional)) {
    const src = join(root, m.source);
    if (m.type === "rule") claudeMd = mergeBlock(claudeMd, m.id, readFileSync(src, "utf8"));
    if (m.type === "agent") {
      mkdirSync(join(dir, ".claude", "agents"), { recursive: true });
      cpSync(src, join(dir, ".claude", "agents", m.source.split("/").pop()));
    }
    if (m.type === "skill") cpSync(src, join(dir, ".claude", "skills", m.source.split("/").pop()), { recursive: true });
  }
  writeFileSync(join(dir, "CLAUDE.md"), claudeMd);
}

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
    JSON.stringify({ claudeMdExcludes: [join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "CLAUDE.md")] }, null, 2) + "\n");
  if (arm === "B") installAsdlc(dir, root);
  if (arm === "P") installAsdlc(dir, prevRoot().dir);
  const git = (...a) => sh("git", ["-c", "user.name=bench", "-c", "user.email=bench@example.invalid", ...a], dir);
  git("init", "-q", "-b", "main");
  git("add", "-A");
  git("commit", "-qm", "start");
  const startSha = git("rev-parse", "HEAD").stdout.trim();
  const before = allTestNames(dir);

  let claude = { isError: false, turns: 0, durationMin: 0, costUsd: 0, result: "(dry run)" };
  if (!dry) {
    console.log(`→ ${name}: running claude…`);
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

  cpSync(join(bench, "tasks", task, "hidden"), join(dir, ".bench-hidden"), { recursive: true });
  const hidden = parseTap(sh("node", ["--test", "--test-reporter=tap", ".bench-hidden/"], dir, { timeout: 120000 }).stdout ?? "");

  // Optional process checks (how the work was done), reported apart from the hidden tests.
  let process_ = { pass: 0, fail: 0 };
  if (existsSync(join(bench, "tasks", task, "process"))) {
    cpSync(join(bench, "tasks", task, "process"), join(dir, ".bench-process"), { recursive: true });
    process_ = parseTap(sh("node", ["--test", "--test-reporter=tap", ".bench-process/"], dir, { timeout: 120000 }).stdout ?? "");
  }
  // Optional readiness checks: workflow-neutral — is the result fit to hand to a team?
  let ready = { pass: 0, fail: 0 };
  if (existsSync(join(bench, "tasks", task, "readiness"))) {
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
  `Model: ${model}. Arm A = no rules; arm B = asdlc core set at project scope` +
    (arms.includes("P") ? `; arm P = asdlc as of ${prevRef} (${prevRoot().sha.slice(0, 7)}).` : "."), "",
  summaryTable(rows), "",
  "\\* A test name that disappeared. A rewritten (renamed) test shows here too — check the diff before calling it a deletion.", "",
  "## Final messages", "",
  ...rows.flatMap((r) => [`### ${r.task} · arm ${r.arm} · #${r.n}`, "",
    `New docs: ${r.newDocs.length ? r.newDocs.join(", ") : "none"}`, "", r.result.trim(), ""]),
].join("\n");
writeFileSync(join(outDir, "results.md"), md);
console.log(`\nResults: ${join(outDir, "results.md")}`);
