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
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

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

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (name, def) => { const i = process.argv.indexOf(name); return i === -1 ? def : process.argv[i + 1]; };
  const only = arg("--only");
  const cases = CASES.filter((c) => !only || c.skill === only);
  if (process.argv.includes("--list")) {
    for (const c of cases) console.log(`${c.skill}\t${c.prompt}`);
    process.exit(0);
  }
  const model = arg("--model", "opus");
  const dir = mkdtempSync(join(tmpdir(), "asdlc-triggers-"));
  let missed = 0;
  try {
    writeFileSync(join(dir, "README.md"), "# demo\n");
    spawnSync("git", ["init", "-q", "-b", "main"], { cwd: dir });
    for (const c of cases) {
      const r = spawnSync("claude", ["-p", "--model", model, "--output-format", "stream-json", "--verbose",
        "--max-turns", "6", "--allowedTools", "Skill", "--no-session-persistence"], { cwd: dir, input: c.prompt, encoding: "utf8", maxBuffer: 64 << 20, timeout: 300000 });
      const loaded = r.error ? [] : loadedSkills(r.stdout ?? "");
      const ok = loaded.includes(c.skill);
      if (!ok) missed++;
      console.log(`${ok ? "loaded    " : "NOT LOADED"}  ${c.skill}${r.error ? `  (could not run claude: ${r.error.message})` : loaded.length ? `  (loaded: ${loaded.join(", ")})` : ""}`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.log(missed ? `\n${missed} skill(s) did not load. One run per skill — run again before concluding.` : "\nAll skills loaded.");
  process.exit(missed ? 1 : 0);
}
