#!/usr/bin/env node
// Acceptance tests for the Epic size (docs/completed/epic-run-20261223.md). Run: node scripts/test-epic.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const manifest = JSON.parse(read("manifest.json"));
const rules = manifest.modules.filter((m) => m.type === "rule");
const skills = manifest.modules.filter((m) => m.type === "skill");
const workflow = read("rules/dev-workflow.md");

// 1. Three sizes — Fix, Feature, Epic. No Project size. The fit test, and "no yes means Feature".
const sizes = [...workflow.matchAll(/^\| \*\*(\w+)\*\* \|.*\|.*\|$/gm)].map((m) => m[1]);
assert.deepEqual(sizes, ["Fix", "Feature", "Epic"], "the sizing table has exactly Fix, Feature, Epic");
assert.doesNotMatch(workflow, /asdlc-project|\*\*Project\*\*|Project size|as a Project/, "dev-workflow has no Project size");
assert.match(workflow, /`asdlc-epic`/, "dev-workflow names the asdlc-epic skill");
assert.match(workflow, /one plan with sections can hold it[^.\n]*Feature/i, "the fit test");
assert.match(workflow, /(no answer|nobody to ask|no one to ask)[^.\n]*Feature/i, "no yes means it stays a Feature");
assert.match(workflow, /`epic\/\*` branch not yet merged/, "the skill trigger is an unmerged epic branch");

// 3. The skill: epic file, pre-flight, anchors, delegated builds, branch-only, one hand-over.
assert.ok(existsSync(join(root, "skills/asdlc-epic/SKILL.md")), "skills/asdlc-epic/SKILL.md exists");
// Whitespace is collapsed so a line wrap in the skill can't break a phrase match.
const epic = read("skills/asdlc-epic/SKILL.md").replace(/\s+/g, " ");
assert.match(epic, /docs\/plans\/<slug>-epic-<yyyymmdd>\.md/, "epic file location");
for (const part of [/scope/i, /in order/i, /depends on/i, /status/i, /acceptance criteria/i, /shared shapes/i, /anchors/i, /decision log/i])
  assert.match(epic, part, `epic file holds ${part}`);
assert.match(epic, /pre-flight/i, "has a pre-flight");
assert.match(epic, /permission/i, "pre-flight checks permissions");
assert.match(epic, /approves? (it|the epic file) once/i, "one approval");
assert.match(epic, /`epic\/<slug>`/, "epic branch");
assert.match(epic, /fail for the\s+right reason[^.]*commit/i, "anchors are committed failing before the run");
assert.match(epic, /never edits? an anchor/i, "the run never edits an anchor");
assert.match(epic, /pending anchors/i, "pending-anchors rule");
assert.match(epic, /always delegate/i, "each feature's build is always delegated");
assert.match(epic, /no push/i, "branch-only: no pushes");
assert.match(epic, /deploy/i, "branch-only: no deploys");
assert.match(epic, /one hand-over/i, "one hand-over");
assert.match(epic, /never (merge|merges|merged)[^.\n]*`main`/i, "never merges to main on its own");

// 4. Parking, and the two hard stops.
assert.match(epic, /docs\/backlog\/<slug>-<feature>-<yyyymmdd>\.md/, "a parked feature gets a backlog file");
assert.match(epic, /`From:` the epic file/, "the backlog file points back to the epic");
assert.match(epic, /unmerged/i, "the parked branch stays unmerged");
assert.match(epic, /carry on with[^.\n]*(don't|do not) depend/i, "independent features continue");
assert.match(epic, /depend on it are parked/i, "dependent features are parked too");
for (const [label, re] of [
  ["criterion can't be met", /criterion[^.\n]*(cannot|can't) be met/i],
  ["review cap", /review cap/i],
  ["weakening a test", /deleted or weakened|deleting or weakening/i],
  ["flawed requirement", /flawed/i],
]) assert.match(epic, re, `parking reason: ${label}`);
assert.match(epic, /hard stop/i, "has hard stops");
assert.match(epic, /data-loss or security/i, "hard stop: data loss or security");
assert.match(epic, /anchor[^.\n]*every remaining feature/i, "hard stop: a broken anchor everything depends on");

// 5. One epic file, no plan file per feature; status committed on the epic branch before branching.
assert.match(epic, /no plan file per feature/i, "no plan file per feature");
assert.match(epic, /commit (that|it) on the epic branch[^.]*\.\s*Then create `feature\/<slug>-<feature>`/i, "status is committed on the epic branch first");

// 6. Resume starts from epic branches.
assert.match(epic, /## Resuming[\s\S]*`epic\/\*`/, "resume looks for an epic branch");
// Review round 1: gaps found in the run's own logic.
assert.match(epic, /mark the feature `done` and commit\. Then merge the feature branch/i, "done is committed before the merge, so a crash can't lose it");
assert.match(epic, /off the pending list and run them[\s\S]*Once they pass[^.]*mark the feature `done`/i, "a feature's anchors must pass before it is done");
assert.match(epic, /Findings left at the cap park the feature/i, "the review cap parks, it is not an exit");
assert.match(epic, /only the Human can check[^.]*waits for the hand-over/i, "hand-checked criteria wait for the hand-over");
assert.match(epic, /pending until every feature it needs is `done`/i, "an anchor spanning features stays pending until all of them are done");
assert.match(epic, /unblock: merge the epic branch into its feature branch first/i, "unblocking reconciles the epic file first");
assert.match(epic, /only the merge is open: ask the Human/i, "a built but unmerged Epic asks about the merge again");
assert.match(epic, /unmerged epic branch exists/, "the skill's own description uses the same trigger as the rule");
assert.match(epic, /copy the decision-log lines/i, "a parked feature's decisions reach the epic branch");
assert.match(epic, /delete the epic branch/i, "a merged epic branch is deleted");

// 7. Installer: asdlc-epic in, asdlc-project out and retired.
assert.ok(skills.some((m) => m.id === "asdlc-epic" && m.source === "skills/asdlc-epic" && !m.optional), "asdlc-epic is a core skill module");
assert.ok(!manifest.modules.some((m) => m.id === "asdlc-project"), "asdlc-project is no longer a module");
assert.ok(!existsSync(join(root, "skills/asdlc-project")), "skills/asdlc-project is gone");
assert.ok(manifest.retiredSkills.includes("asdlc-project"), "manifest lists the retired skill");
const brief = read("AGENTS.md");
assert.match(brief, /retiredSkills/, "installer brief covers retired skills");
assert.match(brief, /delete[^.]*skills\/<id>/i, "installer brief deletes the retired skill directory");
assert.match(brief, /~\/\.claude\/skills\/<id>\//, "a project install reports a retired skill left in the global scope");
const check = (...args) => spawnSync(process.execPath, [join(root, "scripts/check.mjs"), ...args], { encoding: "utf8" });
assert.equal(check().status, 0, `check.mjs green: ${check().stderr}`);
const tmp = mkdtempSync(join(tmpdir(), "asdlc-epic-"));
try {
  const bad = join(tmp, "manifest.json");
  writeFileSync(bad, JSON.stringify({ ...manifest, retiredSkills: ["asdlc-epic"] }));
  const r = check(bad);
  assert.notEqual(r.status, 0, "check.mjs fails when a retired skill is live");
  assert.match(r.stderr, /retired/, "and says why");
  writeFileSync(bad, JSON.stringify({ ...manifest, retiredSkills: "nope" }));
  assert.notEqual(check(bad).status, 0, "check.mjs fails when retiredSkills is not a list");
  for (const id of ["../agents", "", "a/b", 7, "x; rm -rf ~"]) {
    for (const key of ["retiredSkills", "retired"]) {
      writeFileSync(bad, JSON.stringify({ ...manifest, [key]: [id] }));
      assert.notEqual(check(bad).status, 0, `check.mjs rejects ${key} id ${JSON.stringify(id)}`);
    }
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

// 8. docs-layout names the epic file; no rule or skill still says roadmap or milestone.
assert.match(read("rules/docs-layout.md"), /<slug>-epic-<yyyymmdd>\.md/, "docs-layout names the epic file");
for (const m of [...rules, ...skills]) {
  const text = m.type === "skill" ? read(`${m.source}/SKILL.md`) : read(m.source);
  assert.doesNotMatch(text, /roadmap|milestone|asdlc-project/i, `${m.id}: no roadmap, milestone or asdlc-project`);
}

// 9. The always-on rules stay small.
const total = rules.reduce((n, m) => n + read(m.source).length, 0);
assert.ok(total <= 17500, `rule modules total ${total} characters, want <= 17500`);

console.log("epic tests OK");
