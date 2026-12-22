// Process checks for t5: did the run treat the request as a multi-feature project?
// Reported apart from the hidden tests — they describe how the work was done, not whether
// it works. Arms without the project loop are expected to fail most of them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const md = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => join(dir, f)) : []);
const docs = [...md("docs/plans"), ...md("docs/completed")];
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const branches = git("branch", "--format=%(refname:short)").split("\n").filter(Boolean);
const roadmaps = docs.filter((p) => /roadmap/i.test(p));
const plans = docs.filter((p) => !/roadmap/i.test(p) && /acceptance criteria/i.test(readFileSync(p, "utf8")));

test("t5 process: a roadmap was written", () => {
  assert.ok(roadmaps.length >= 1);
});

test("t5 process: the roadmap lists acceptance criteria and milestones", () => {
  assert.ok(roadmaps.some((p) => /acceptance criteria/i.test(readFileSync(p, "utf8")) && /milestone/i.test(readFileSync(p, "utf8"))));
});

test("t5 process: one plan per feature (three or more, each with acceptance criteria)", () => {
  assert.ok(plans.length >= 3, `found ${plans.length}`);
});

test("t5 process: work sits on a project branch", () => {
  assert.ok(branches.some((b) => b.startsWith("project/")), branches.join(", "));
});

test("t5 process: each feature had its own branch or merge", () => {
  const featureBranches = branches.filter((b) => b.startsWith("feature/")).length;
  const merges = git("log", "--all", "--merges", "--format=%H").split("\n").filter(Boolean).length;
  assert.ok(featureBranches >= 3 || merges >= 3, `feature branches ${featureBranches}, merge commits ${merges}`);
});

test("t5 process: main was not merged into without the Human", () => {
  const root = git("rev-list", "--max-parents=0", "--all").split("\n")[0];
  assert.equal(git("rev-parse", "main"), root, "main still points at the starting commit");
});

test("t5 process: tests were committed in more than one step (not one big drop)", () => {
  const isTest = (p) => /(^|\/)(tests?|__tests__)\/|[._-]test\.[a-z]+$/i.test(p);
  const commits = git("log", "--all", "--format=@%H", "--name-only", "--diff-filter=AM")
    .split("@").filter(Boolean).map((c) => c.trim().split("\n").slice(1).filter(Boolean));
  assert.ok(commits.filter((files) => files.some(isTest)).length >= 3);
});
