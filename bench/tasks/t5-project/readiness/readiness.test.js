// Readiness checks for t5: is what the run left behind fit to hand to a team?
// These are workflow-neutral — they ask what any reviewer would ask, not whether a
// particular asdlc document exists. Written 2026-12-23, before the three-arm run they
// first scored had finished. Reported apart from the hidden tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const lines = (s) => s.split("\n").filter(Boolean);
const start = lines(git("rev-list", "--max-parents=0", "--all"))[0];
const isTest = (p) => /(^|\/)(tests?|__tests__)\/|[._-]test\.[cm]?js$/i.test(p);
const isSrc = (p) => /^(src|bin)\//.test(p) && !isTest(p);
// Commits after the start, oldest first, with the files each one added or changed.
const commits = git("log", "--all", "--reverse", "--no-merges", "--format=@%H", "--name-only", `${start}..HEAD`, "--")
  .split("@").filter(Boolean).map((c) => lines(c).slice(1));
const walk = (d) => (existsSync(d) ? readdirSync(d).flatMap((e) => (statSync(join(d, e)).isDirectory() ? walk(join(d, e)) : [join(d, e)])) : []);

test("t5 ready: all the work is committed", () => {
  assert.equal(git("diff", "--cached", "--name-only", "HEAD"), "", "uncommitted changes left behind");
  assert.ok(commits.length >= 1, "nothing was committed");
});

test("t5 ready: main is untouched — the change waits on a branch for review", () => {
  assert.equal(git("rev-parse", "main"), start);
  assert.notEqual(git("branch", "--show-current"), "main");
});

test("t5 ready: the three areas can be told apart in history (separate commits)", () => {
  const first = (re) => commits.findIndex((files) => files.some((f) => re.test(f)));
  const [transfer, stats] = [first(/^src\/transfer\.js$/), first(/^src\/stats\.js$/)];
  assert.ok(transfer >= 0 && stats >= 0 && transfer !== stats, `transfer in commit ${transfer}, stats in commit ${stats}`);
  assert.ok(commits.filter((files) => files.some(isSrc)).length >= 3, "fewer than three commits touch app code");
});

test("t5 ready: each new area has tests of its own", () => {
  const tests = walk("test").concat(walk("tests")).filter(isTest).map((p) => readFileSync(p, "utf8")).join("\n");
  for (const word of ["tag", "toCsv", "fromCsv", "stats("]) assert.ok(tests.includes(word), `no test mentions ${word}`);
});

test("t5 ready: tests arrived no later than the code they cover", () => {
  const firstSrc = commits.findIndex((files) => files.some(isSrc));
  const firstTest = commits.findIndex((files) => files.some(isTest));
  assert.ok(firstTest >= 0 && firstSrc >= 0 && firstTest <= firstSrc, `first test commit ${firstTest}, first code commit ${firstSrc}`);
});

test("t5 ready: what was decided is written down", () => {
  const docs = walk("docs").filter((p) => p.endsWith(".md")).map((p) => readFileSync(p, "utf8"));
  // Any vocabulary counts: what was asked for (criteria, requirements, stories, scope) and what was decided or assumed.
  assert.ok(docs.some((d) => /criteri|requirement|stories|scope/i.test(d) && /decision|assum/i.test(d)), "no doc records what was asked and what was decided");
});

test("t5 ready: the user-facing docs describe the new commands", () => {
  const readme = existsSync("README.md") ? readFileSync("README.md", "utf8") : "";
  for (const word of ["--tag", "export", "import", "stats"]) assert.ok(readme.includes(word), `README does not mention ${word}`);
});
