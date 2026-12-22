#!/usr/bin/env node
// Acceptance tests for workflow sizing (docs/plans/workflow-sizing-20261222.md). Run: node scripts/test-workflow-sizing.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mergeBlock, removeBlock } from "./merge.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const manifest = JSON.parse(read("manifest.json"));
const rules = manifest.modules.filter((m) => m.type === "rule");
const skills = manifest.modules.filter((m) => m.type === "skill");
const workflow = read("rules/dev-workflow.md");

const SKILLS = ["asdlc-project", "asdlc-brainstorm", "asdlc-ui", "asdlc-release", "asdlc-claude-md"];
const RETIRED = ["production-releases", "repo-claude-md-guidance", "frontend-design"];

// 1. dev-workflow defines exactly three sizes, each with a path, and names the skill for each on-demand part.
const sizes = [...workflow.matchAll(/^\| \*\*(\w+)\*\* \|.*\|.*\|$/gm)].map((m) => m[1]);
assert.deepEqual(sizes, ["Fix", "Feature", "Project"], "the sizing table has exactly Fix, Feature, Project");
for (const s of SKILLS) assert.ok(workflow.includes(`\`${s}\``), `dev-workflow names the ${s} skill`);
assert.match(workflow, /re-?siz/i, "dev-workflow says a size can be changed on evidence");

// 2. Every skill a rule names exists as a skill module with a SKILL.md, and the manifest check is green.
const named = new Set(rules.flatMap((m) => read(m.source).match(/`asdlc-[a-z-]+`/g) ?? []).map((s) => s.slice(1, -1)));
for (const s of SKILLS) assert.ok(named.has(s), `${s} is named by a rule`);
for (const s of named) {
  const mod = skills.find((m) => m.id === s);
  assert.ok(mod, `skill ${s}, named in a rule, is in the manifest`);
  assert.equal(mod.source, `skills/${s}`);
  assert.ok(!mod.optional, `${s} is in the core set`);
  const front = read(`${mod.source}/SKILL.md`).split("---")[1] ?? "";
  assert.match(front, new RegExp(`^name:\\s*${s}\\s*$`, "m"), `${s}: frontmatter name matches`);
  assert.match(front, /^description:\s*\S/m, `${s}: has a description`);
  assert.doesNotMatch(front, /disable-model-invocation:\s*true/, `${s}: the model must be able to load it`);
}
// Frontmatter must be plain YAML: an unquoted value can't contain ": ".
for (const m of skills) {
  const front = read(`${m.source}/SKILL.md`).split("---")[1] ?? "";
  for (const l of front.trim().split("\n")) assert.doesNotMatch(l.replace(/^[\w-]+: /, ""), /: /, `${m.id}: frontmatter line needs no quoting: ${l}`);
}
const check = (...args) => spawnSync(process.execPath, [join(root, "scripts/check.mjs"), ...args], { encoding: "utf8" });
assert.equal(check().status, 0, `check.mjs green: ${check().stderr}`);

// 3. The always-on rules shrink.
const total = rules.reduce((n, m) => n + read(m.source).length, 0);
assert.ok(total <= 17500, `rule modules total ${total} characters, want <= 17500`);

// 4. The three rules are retired; their content lives in skills; no rule uses the old names.
for (const id of RETIRED) {
  assert.ok(!manifest.modules.some((m) => m.id === id), `${id} is no longer a module`);
  assert.ok(!existsSync(join(root, `rules/${id}.md`)), `rules/${id}.md is gone`);
}
for (const m of rules)
  assert.doesNotMatch(read(m.source), /Production releases|Frontend UI design|What belongs in a repo CLAUDE\.md|production-releases|repo-claude-md-guidance|frontend-design/, `${m.id}: no reference to a retired rule`);
assert.doesNotMatch(workflow, /\*\*Brainstorm \(optional|\*\*Stack \(new projects only\)/, "brainstorm and stack text left dev-workflow");
const skill = (s) => read(`skills/${s}/SKILL.md`);
assert.match(skill("asdlc-release"), /`prod`/, "release skill keeps the prod tag");
assert.match(skill("asdlc-release"), /hotfix/i, "release skill keeps the hotfix flow");
assert.match(skill("asdlc-release"), /Never tag or push a release without confirmation/, "release skill keeps the confirmation rule");
assert.match(skill("asdlc-claude-md"), /README\.md/, "claude-md skill keeps the README split");
assert.match(skill("asdlc-claude-md"), /information hiding/i, "claude-md skill keeps nested-file guidance");
assert.match(skill("asdlc-ui"), /Design by selection/, "ui skill keeps design by selection");
assert.match(skill("asdlc-ui"), /Motivation[\s\S]*Goal[\s\S]*Usability/, "ui skill keeps requirement gathering");
assert.match(skill("asdlc-brainstorm"), /docs\/research\/<slug>-brainstorm-/, "brainstorm skill keeps its output doc");
assert.match(skill("asdlc-brainstorm"), /docs\/research\/<slug>-stack-/, "brainstorm skill keeps the stack doc");

// 5. Re-installing over an old install removes retired blocks and keeps everything else.
assert.deepEqual([...(manifest.retired ?? [])].sort(), [...RETIRED].sort(), "manifest lists the retired rule ids");
let old = "# My project\n\nMy own notes.\n";
for (const id of [...RETIRED, "dev-workflow"]) old = mergeBlock(old, id, `## ${id}\nold text`);
let now = old;
for (const id of manifest.retired ?? []) now = removeBlock(now, id);
for (const id of RETIRED) assert.ok(!now.includes(`asdlc:${id} `), `${id} block removed`);
assert.ok(now.includes("My own notes."), "unmanaged content kept");
assert.ok(now.includes("asdlc:dev-workflow START"), "live blocks kept");
assert.equal(removeBlock(now, RETIRED[0]), now, "removing an absent block changes nothing");
const fenced = "# Mine\n\n```\na\n\n\n\nb\n```\n";
assert.equal(removeBlock(fenced, RETIRED[0]), fenced, "an absent block leaves blank lines in the user's content alone");
assert.equal(removeBlock(mergeBlock(fenced, "x", "X"), "x"), fenced, "install then remove restores the file exactly");
assert.equal(removeBlock(`one\n\n${mergeBlock("", "x", "X")}\n\ntwo\n`, "x"), "one\n\ntwo\n", "neighbours keep a blank line between them");
assert.equal(removeBlock(mergeBlock("", "x", "X"), "x"), "", "a file that was only the block ends up empty");
const brief = read("AGENTS.md");
assert.match(brief, /retired/, "installer brief covers retired modules");
assert.match(brief, /--remove/, "installer brief removes them with merge.mjs --remove");
// check.mjs rejects a manifest where a retired id is still a live module.
const tmp = mkdtempSync(join(tmpdir(), "asdlc-check-"));
try {
  // The CLI reports an absent block as absent, and does not rewrite the file.
  const target = join(tmp, "CLAUDE.md");
  writeFileSync(target, fenced);
  const cli = (...a) => spawnSync(process.execPath, [join(root, "scripts/merge.mjs"), target, ...a], { encoding: "utf8", input: "X" });
  let c = cli("frontend-design", "--remove");
  assert.equal(c.status, 0);
  assert.match(c.stdout, /^no asdlc:frontend-design block/, "absent block is reported as absent");
  assert.equal(readFileSync(target, "utf8"), fenced, "absent block: file untouched");
  cli("frontend-design");
  c = cli("frontend-design", "--remove");
  assert.match(c.stdout, /^removed asdlc:frontend-design/, "present block is reported as removed");
  assert.equal(readFileSync(target, "utf8"), fenced, "present block: file restored");

  const bad = join(tmp, "manifest.json");
  writeFileSync(bad, JSON.stringify({ ...manifest, retired: ["dev-workflow"] }));
  const r = check(bad);
  assert.notEqual(r.status, 0, "check.mjs fails when a retired id is live");
  assert.match(r.stderr, /retired/, "and says why");
  writeFileSync(bad, JSON.stringify({ ...manifest, retired: "nope" }));
  assert.notEqual(check(bad).status, 0, "check.mjs fails when retired is not a list");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

// 6. The project skill states the loop's rules.
const project = skill("asdlc-project");
assert.match(project, /docs\/plans\/<slug>-roadmap-<yyyymmdd>\.md/, "roadmap location");
for (const part of [/acceptance criteria/i, /milestone/i, /order/i, /status/i]) assert.match(project, part, `roadmap holds ${part}`);
assert.match(project, /approv\w+ (it )?once|one approval/i, "one up-front approval");
assert.match(project, /`project\/<slug>`/, "project branch");
assert.match(project, /never (merge|merges|merged)[^.\n]*`main`|`main`[^.\n]*never automatic/i, "never merges to main automatically");
for (const [label, re] of [
  ["criterion can't be met", /criterion[^.\n]*(cannot|can't) be met/i],
  ["review cap", /review cap|2 (review )?rounds/i],
  ["flawed requirement", /flawed/i],
  ["weakening a test", /deleting or weakening/i],
  ["data loss or security", /data-loss or security/i],
]) assert.match(project, re, `stop condition: ${label}`);
assert.match(project, /hand[- ]over|hands? over/i, "hand-over at each milestone");
assert.match(project, /resume/i, "resumes from the roadmap");

console.log("workflow-sizing tests OK");
