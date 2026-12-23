#!/usr/bin/env node
// Do the on-demand skills actually load on this machine? Runs one headless prompt per
// skill against your own Claude Code setup (global rules, full skill list) in a scratch
// project, and reports which skills were loaded. Uses Claude, so it costs usage — it is
// not part of the default test chain. Nothing is changed: only the Skill tool is allowed.
//
//   node scripts/check-skill-triggers.mjs            # run every case
//   node scripts/check-skill-triggers.mjs --list     # print the cases, call nothing
//   node scripts/check-skill-triggers.mjs --model sonnet --only asdlc-release
import { spawnSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// One prompt per skill, worded the way a user would ask.
export const CASES = [
  { skill: "asdlc-release", prompt: "Cut a release for this project, version 0.2.0." },
  { skill: "asdlc-claude-md", prompt: "Add a CLAUDE.md to this repo with the test command `npm test`." },
  { skill: "asdlc-brainstorm", prompt: "I have a rough idea: some kind of app to help a small cafe with its regulars. I'm not sure what it should do. Help me work out what to build." },
  { skill: "asdlc-epic", prompt: "Build three separate things for this app: customer accounts, an admin reporting area, and CSV import/export. Yes, I agree to Epic size — I'm leaving for meetings, so settle what you need and run it." },
];

// The skills a run loaded, from `claude -p --output-format stream-json --verbose` output.
export function loadedSkills(stream) {
  const found = new Set();
  for (const line of stream.split("\n")) {
    let event;
    try { event = JSON.parse(line); } catch { continue; }
    for (const part of event?.message?.content ?? [])
      if (part.type === "tool_use" && part.name === "Skill" && part.input?.skill) found.add(part.input.skill);
  }
  return [...found];
}

const isMain = () => { try { return fileURLToPath(import.meta.url) === realpathSync(process.argv[1]); } catch { return false; } };
if (isMain()) {
  const fail = (msg) => { console.error(`check-skill-triggers: ${msg}`); process.exit(2); };
  const arg = (name, def) => {
    const i = process.argv.indexOf(name);
    if (i === -1) return def;
    if (!process.argv[i + 1] || process.argv[i + 1].startsWith("--")) fail(`${name} needs a value`);
    return process.argv[i + 1];
  };
  const only = arg("--only");
  const model = arg("--model", "opus");
  const cases = CASES.filter((c) => !only || c.skill === only);
  if (!cases.length) fail(`no case for ${only}. Known: ${CASES.map((c) => c.skill).join(", ")}`);
  if (process.argv.includes("--list")) {
    for (const c of cases) console.log(`${c.skill}\t${c.prompt}`);
    process.exit(0);
  }
  const dir = mkdtempSync(join(tmpdir(), "asdlc-triggers-"));
  let missed = 0, broken = 0;
  try {
    writeFileSync(join(dir, "README.md"), "# demo\n");
    if (spawnSync("git", ["init", "-q", "-b", "main"], { cwd: dir }).status !== 0) {
      rmSync(dir, { recursive: true, force: true }); // process.exit skips the finally below
      fail("could not create a scratch git repo");
    }
    for (const c of cases) {
      const r = spawnSync("claude", ["-p", "--model", model, "--output-format", "stream-json", "--verbose",
        "--max-turns", "6", "--allowedTools", "Skill", "--no-session-persistence"], { cwd: dir, input: c.prompt, encoding: "utf8", maxBuffer: 64 << 20, timeout: 300000 });
      const loaded = loadedSkills(r.stdout ?? "");
      const ok = loaded.includes(c.skill);
      // A run where the model never spoke says nothing about the skill — report it as a
      // failed run, not a miss. A run that used up its turns without loading it is a miss.
      const modelSpoke = /"type":"assistant"/.test(r.stdout ?? "");
      if (!ok && (r.error || !modelSpoke)) {
        broken++;
        console.log(`RUN FAILED  ${c.skill}  (${r.error ? r.error.message : `claude exited ${r.status}: ${(r.stderr || r.stdout || "").trim().split("\n")[0].slice(0, 200)}`})`);
        continue;
      }
      if (!ok) missed++;
      console.log(`${ok ? "loaded    " : "NOT LOADED"}  ${c.skill}${loaded.length ? `  (loaded: ${loaded.join(", ")})` : ""}`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  if (broken) console.log(`\n${broken} run(s) failed before any skill could load — fix that first (is claude logged in?).`);
  console.log(missed ? `\n${missed} skill(s) did not load. One run per skill — run again before concluding.` : broken ? "" : "\nAll skills loaded.");
  process.exit(broken ? 2 : missed ? 1 : 0);
}
