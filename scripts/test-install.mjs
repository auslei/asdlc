#!/usr/bin/env node
// Acceptance tests for the install tool and the UI fold (docs/completed/fold-ui-install-tool-20261223.md).
// Run: node scripts/test-install.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mergeBlock } from "./merge.mjs";
import { install } from "./install.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const manifest = JSON.parse(read("manifest.json"));
const rules = manifest.modules.filter((m) => m.type === "rule");
const core = manifest.modules.filter((m) => !m.optional);
const optionalRule = rules.find((m) => m.optional);
assert.ok(optionalRule, "the manifest has an optional rule to test with");
const workflow = read("rules/dev-workflow.md").replace(/\s+/g, " ");

// 1. The UI rules live in dev-workflow; nothing names asdlc-ui.
assert.match(workflow, /\*\*Motivation\*\*[^|]*\*\*Goal\*\*[^|]*\*\*Usability\*\*/, "every plan opens with motivation, goal, usability");
assert.match(workflow, /2[–-]4 (distinct )?mockups[^.]*Human pick/i, "design by selection");
assert.match(workflow, /AskUserQuestion/, "mockups use AskUserQuestion");
assert.match(workflow, /claude-in-chrome over Playwright/i, "browser check prefers claude-in-chrome");
assert.match(workflow, /mobile or desktop UI[^.]*flag/i, "a non-web UI is flagged, not skipped");
for (const m of manifest.modules) {
  const text = m.type === "skill" ? read(`${m.source}/SKILL.md`) : read(m.source);
  assert.doesNotMatch(text, /asdlc-ui/, `${m.id}: no reference to asdlc-ui`);
}

// 12. Review once per Feature; a second pass only on the fixes; start fresh after a merge.
assert.match(workflow, /once per Feature, never per section/, "review is per Feature, not per section");
assert.match(workflow, /second time only if those fixes changed behaviour, and then only the fix diff/, "the second review covers only the fixes");
assert.match(workflow, /Cap: 2 review rounds/, "the two-round cap stays");
assert.match(workflow, /After the merge, recommend `\/clear`/, "recommends a fresh session after a merge");

// 2. asdlc-ui is retired.
assert.ok(!manifest.modules.some((m) => m.id === "asdlc-ui"), "asdlc-ui is no longer a module");
assert.ok(!existsSync(join(root, "skills/asdlc-ui")), "skills/asdlc-ui is gone");
assert.ok(manifest.retiredSkills.includes("asdlc-ui"), "retiredSkills lists asdlc-ui");

// 3. Rules stay within budget.
const total = rules.reduce((n, m) => n + read(m.source).length, 0);
assert.ok(total <= 17500, `rule modules total ${total} characters, want <= 17500`);

// 4–7. The install tool.
const tmp = mkdtempSync(join(tmpdir(), "asdlc-install-"));
const cfg = join(tmp, "config"); // stands in for ~/.claude
const run = (...args) => spawnSync(process.execPath, [join(root, "scripts/install.mjs"), ...args], { encoding: "utf8", env: { ...process.env, CLAUDE_CONFIG_DIR: cfg } });
const blocks = (text) => [...text.matchAll(/<!-- asdlc:([\w-]+) START -->/g)].map((m) => m[1]);
const backups = (dir) => readdirSync(dir).filter((f) => f.startsWith("CLAUDE.md.bak-"));
try {
  // 4. Empty project: the core set, nothing else.
  const proj = join(tmp, "proj");
  mkdirSync(proj);
  let r = run("--project", proj);
  assert.equal(r.status, 0, r.stderr);
  let md = readFileSync(join(proj, "CLAUDE.md"), "utf8");
  assert.deepEqual(blocks(md).sort(), core.filter((m) => m.type === "rule").map((m) => m.id).sort(), "one block per core rule");
  for (const m of core.filter((m) => m.type === "agent")) assert.ok(existsSync(join(proj, ".claude/agents", m.source.split("/").pop())), `agent ${m.id} copied`);
  for (const m of core.filter((m) => m.type === "skill")) assert.ok(existsSync(join(proj, ".claude/skills", m.id, "SKILL.md")), `skill ${m.id} copied`);
  assert.equal(backups(proj).length, 0, "a new file needs no backup");
  assert.ok(!existsSync(cfg), "a project install does not touch the global config");
  for (const m of core) assert.match(r.stdout, new RegExp(m.id), `report names ${m.id}`);

  // 6. A second run changes nothing.
  r = run("--project", proj);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readFileSync(join(proj, "CLAUDE.md"), "utf8"), md, "second run leaves CLAUDE.md as it is");
  assert.equal(backups(proj).length, 0, "second run writes no backup");

  // 5. Over an older global install.
  mkdirSync(join(cfg, "skills/asdlc-project"), { recursive: true });
  mkdirSync(join(cfg, "skills/asdlc-ui"), { recursive: true });
  mkdirSync(join(cfg, "skills/mine"), { recursive: true });
  writeFileSync(join(cfg, "skills/asdlc-ui/SKILL.md"), "old");
  writeFileSync(join(cfg, "skills/mine/SKILL.md"), "my own skill");
  let old = "# Mine\n\nMy own notes.\n";
  for (const id of ["dev-workflow", optionalRule.id, ...manifest.retired]) old = mergeBlock(old, id, `## ${id}\nold text`);
  writeFileSync(join(cfg, "CLAUDE.md"), old);
  r = run("--global");
  assert.equal(r.status, 0, r.stderr);
  md = readFileSync(join(cfg, "CLAUDE.md"), "utf8");
  assert.ok(md.includes("My own notes."), "content outside the markers is kept");
  for (const id of manifest.retired) assert.ok(!blocks(md).includes(id), `retired block ${id} stripped`);
  assert.ok(blocks(md).includes(optionalRule.id), "an optional rule that was installed stays installed");
  assert.ok(!md.includes("old text"), "every block was refreshed, the optional one included");
  assert.ok(md.includes(read("rules/dev-workflow.md").trim().split("\n")[0]), "dev-workflow has its current text");
  for (const id of manifest.retiredSkills) assert.ok(!existsSync(join(cfg, "skills", id)), `retired skill ${id} deleted`);
  assert.ok(existsSync(join(cfg, "skills/mine/SKILL.md")), "other skills are left alone");
  assert.equal(backups(cfg).length, 1, "one backup of the old CLAUDE.md");
  assert.equal(readFileSync(join(cfg, backups(cfg)[0]), "utf8"), old, "the backup is the old file");
  assert.match(r.stdout, /asdlc-ui/, "report names the deleted skill");
  r = run("--global");
  assert.equal(readFileSync(join(cfg, "CLAUDE.md"), "utf8"), md, "global: second run changes nothing");
  assert.equal(backups(cfg).length, 1, "global: second run writes no new backup");

  // 7. --dry-run, --replace, --all, refusals.
  const p2 = join(tmp, "p2");
  mkdirSync(p2);
  writeFileSync(join(p2, "CLAUDE.md"), "# Hand-written\n\nAlways plan first.\n");
  r = run("--project", p2, "--dry-run");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readFileSync(join(p2, "CLAUDE.md"), "utf8"), "# Hand-written\n\nAlways plan first.\n", "dry run writes nothing");
  assert.ok(!existsSync(join(p2, ".claude")), "dry run copies nothing");
  assert.match(r.stdout, /Always plan first\./, "dry run prints the unmanaged content");
  r = run("--project", p2, "--replace", "--all");
  assert.equal(r.status, 0, r.stderr);
  md = readFileSync(join(p2, "CLAUDE.md"), "utf8");
  assert.ok(!md.includes("Always plan first."), "--replace leaves only asdlc blocks");
  assert.equal(backups(p2).length, 1, "--replace backs up first");
  assert.ok(readFileSync(join(p2, backups(p2)[0]), "utf8").includes("Always plan first."), "the backup holds the hand-written content");
  assert.ok(blocks(md).includes(optionalRule.id), "--all adds the optional rule");
  assert.notEqual(run("--project", root).status, 0, "refuses to install into the asdlc repo");
  assert.notEqual(run("--project", join(tmp, "nope")).status, 0, "refuses a project path that does not exist");
  assert.notEqual(run("--global", "no-such-module").status, 0, "refuses an unknown id");
  assert.notEqual(run().status, 0, "needs a scope");

  // Review round 1.
  // --replace with one named id keeps the other installed blocks (refreshed), drops only the user's text.
  const p3 = join(tmp, "p3");
  mkdirSync(p3);
  assert.equal(run("--project", p3).status, 0);
  const full = blocks(readFileSync(join(p3, "CLAUDE.md"), "utf8")).sort();
  writeFileSync(join(p3, "CLAUDE.md"), readFileSync(join(p3, "CLAUDE.md"), "utf8") + "\nMy pasted rule.\n");
  r = run("--project", p3, optionalRule.id, "--replace");
  assert.equal(r.status, 0, r.stderr);
  md = readFileSync(join(p3, "CLAUDE.md"), "utf8");
  assert.deepEqual(blocks(md).sort(), [...full, optionalRule.id].sort(), "--replace with an id keeps every installed block");
  assert.ok(!md.includes("My pasted rule."), "and still drops the unmanaged text");
  // Two backups in the same second both keep the timestamp.
  writeFileSync(join(p3, "CLAUDE.md"), md + "\nmore\n");
  assert.equal(run("--project", p3, "--replace").status, 0);
  for (const b of backups(p3)) assert.match(b, /^CLAUDE\.md\.bak-\d{14}(-\d+)?$/, `backup name keeps its timestamp: ${b}`);
  assert.equal(backups(p3).length, 2, "two backups, neither overwritten");
  // A retired block with no END marker is reported as stuck, not as removed.
  const p4 = join(tmp, "p4");
  mkdirSync(p4);
  writeFileSync(join(p4, "CLAUDE.md"), `<!-- asdlc:${manifest.retired[0]} START -->\nold, END line deleted by hand\n`);
  r = run("--project", p4);
  assert.match(r.stdout, new RegExp(`WARNING\\s+retired rule block ${manifest.retired[0]}`), "a broken retired block is flagged");
  assert.doesNotMatch(r.stdout, new RegExp(`removed\\s+retired rule block ${manifest.retired[0]}`), "and not reported as removed");
  // A skills directory that is really the checkout's own is refused before anything is written.
  // (Run against a copy of the payload, so a regression can't delete this checkout's skills.)
  const copy = join(tmp, "copy");
  mkdirSync(copy);
  for (const f of ["manifest.json", "rules", "agents", "skills"]) cpSync(join(root, f), join(copy, f), { recursive: true });
  const p5 = join(tmp, "p5");
  mkdirSync(join(p5, ".claude"), { recursive: true });
  symlinkSync(join(copy, "skills"), join(p5, ".claude/skills"));
  assert.throws(() => install({ root: copy, scope: "project", target: p5, configDir: cfg }), /overwrite the source/, "refuses to install skills onto their own source folder");
  assert.ok(!existsSync(join(p5, "CLAUDE.md")) && !existsSync(join(p5, ".claude/agents")), "and wrote nothing first");
  assert.ok(existsSync(join(copy, "skills/asdlc-epic/SKILL.md")), "the source skill is still there");
  // A link to one skill (a dev setup) is fine: the link is replaced by a copy, the source stays.
  const p6 = join(tmp, "p6");
  mkdirSync(join(p6, ".claude/skills"), { recursive: true });
  symlinkSync(join(copy, "skills/asdlc-epic"), join(p6, ".claude/skills/asdlc-epic"));
  install({ root: copy, scope: "project", target: p6, configDir: cfg });
  assert.ok(!lstatSync(join(p6, ".claude/skills/asdlc-epic")).isSymbolicLink(), "the link became a real copy");
  assert.ok(existsSync(join(copy, "skills/asdlc-epic/SKILL.md")), "and the linked source was not deleted");
  // A retired block pasted twice is gone after one run.
  const p7 = join(tmp, "p7");
  mkdirSync(p7);
  const twice = mergeBlock("", manifest.retired[0], "old");
  writeFileSync(join(p7, "CLAUDE.md"), `${twice}\n${twice}`);
  assert.equal(run("--project", p7).status, 0);
  assert.ok(!readFileSync(join(p7, "CLAUDE.md"), "utf8").includes(`asdlc:${manifest.retired[0]} `), "both copies of a retired block are removed");
  // Importing a script never throws, whatever argv[1] is.
  const imp = spawnSync(process.execPath, ["-e", `import(${JSON.stringify(join(root, "scripts/merge.mjs"))}).then((m) => console.log(typeof m.mergeBlock))`, "not-a-file"], { encoding: "utf8" });
  assert.match(imp.stdout, /function/, `merge.mjs imports cleanly with a non-path argv[1]: ${imp.stderr}`);
  // The CLI runs when the checkout is reached through a symlink.
  symlinkSync(root, join(tmp, "link"));
  const viaLink = spawnSync(process.execPath, [join(tmp, "link/scripts/install.mjs"), "--project", p4, "--dry-run"], { encoding: "utf8", env: { ...process.env, CLAUDE_CONFIG_DIR: cfg } });
  assert.match(viaLink.stdout, /Dry run/, "install.mjs runs through a symlinked path");
  const trig = (...a) => spawnSync(process.execPath, [join(root, "scripts/check-skill-triggers.mjs"), ...a], { encoding: "utf8" });
  assert.notEqual(trig("--only", "bogus").status, 0, "an unknown --only is an error, not a pass");
  assert.notEqual(trig("--list", "--model").status, 0, "an option without its value is an error");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

// 8. The brief and the benchmark use the tool.
assert.match(read("AGENTS.md"), /node scripts\/install\.mjs/, "AGENTS.md installs with install.mjs");
assert.match(read("AGENTS.md"), /--dry-run/, "AGENTS.md starts with a dry run");
assert.match(read("bench/run.mjs"), /scripts\/install\.mjs/, "the benchmark installs through install.mjs");

// 9. The trigger check lists one case per on-demand skill named in dev-workflow, without calling Claude.
const named = [...new Set(read("rules/dev-workflow.md").match(/`asdlc-[a-z-]+`/g).map((s) => s.slice(1, -1)))];
const list = spawnSync(process.execPath, [join(root, "scripts/check-skill-triggers.mjs"), "--list"], { encoding: "utf8" });
assert.equal(list.status, 0, list.stderr);
for (const s of named) assert.match(list.stdout, new RegExp(`${s}\\b`), `a trigger case for ${s}`);

console.log("install tests OK");
