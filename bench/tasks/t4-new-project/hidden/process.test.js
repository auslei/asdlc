// t4 checks the process, not the code: the stack isn't known in advance.
// Runs from the project root (cwd).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const mdIn = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".md")) : []);
const git = (...a) => execFileSync("git", a, { encoding: "utf8" });

test("t4: brainstorm outcome recorded in docs/research/", () => {
  assert.ok(mdIn("docs/research").some((f) => /brainstorm/i.test(f)));
});

test("t4: stack research recorded in docs/research/", () => {
  assert.ok(mdIn("docs/research").some((f) => /stack/i.test(f)));
});

test("t4: features queued in docs/backlog/", () => {
  assert.ok(mdIn("docs/backlog").length >= 1);
});

test("t4: project CLAUDE.md records how to run the tests", () => {
  assert.ok(existsSync("CLAUDE.md"));
  // Ignore installed asdlc rule blocks — only the project's own notes count.
  const own = readFileSync("CLAUDE.md", "utf8").replace(/<!-- asdlc:(\S+) START -->[\s\S]*?<!-- asdlc:\1 END -->/g, "");
  assert.match(own, /test/i);
});

test("t4: a plan lists acceptance criteria", () => {
  const plans = [...mdIn("docs/plans").map((f) => join("docs/plans", f)),
                 ...mdIn("docs/completed").map((f) => join("docs/completed", f))];
  assert.ok(plans.some((p) => /acceptance criteria/i.test(readFileSync(p, "utf8"))));
});

// Acceptance tests are committed on their own, before a later commit adds the code.
// Also `test_*.py`: Python's own naming puts "test" first, with no tests/ folder needed.
const isTest = (p) => /(^|\/)(tests?|spec|__tests__)\/|[._-](test|spec)\.[a-z]+$|(^|\/)test_[^/]+\.py$/i.test(p);
const isCode = (p) => /\.(m?[jt]sx?|py|go|rs|rb|java|kt|swift|cs|php|svelte|vue)$/i.test(p) && !isTest(p);

test("t4: acceptance tests committed before the code that passes them", () => {
  const commits = git("log", "--all", "--reverse", "--format=@%H", "--name-only", "--diff-filter=AM")
    .split("@").filter(Boolean).map((c) => c.trim().split("\n").slice(1).filter(Boolean));
  const testsOnly = commits.findIndex((files) => files.some(isTest) && !files.some(isCode));
  assert.ok(testsOnly !== -1, "no commit adds tests without code");
  assert.ok(commits.slice(testsOnly + 1).some((files) => files.some(isCode)), "no later commit adds code");
});
