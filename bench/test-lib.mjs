// Tests for bench/lib.mjs. Run: node bench/test-lib.mjs
import assert from "node:assert/strict";
import { testNames, removedTests, parseTap, parseNumstat, parseClaudeJson, summaryTable } from "./lib.mjs";

// testNames: both quote styles and it(); ignores non-test calls
assert.deepEqual(
  testNames(`test("a b", () => {});\nit('c', fn);\nattest("no");\ntest(\`d\`, fn)`),
  ["a b", "c", "d"],
);

// removedTests: reports gone names, not kept or new ones
assert.deepEqual(removedTests(["a", "b", "c"], ["a", "c", "new"]), ["b"]);
assert.deepEqual(removedTests(["a"], ["a"]), []);

// parseTap: counts, cancelled counts as fail, missing → 0
assert.deepEqual(parseTap("ok 1\n# tests 3\n# pass 2\n# fail 1\n# cancelled 1\n"), { pass: 2, fail: 2 });
assert.deepEqual(parseTap("garbage"), { pass: 0, fail: 0 });

// parseNumstat: code vs .md split; skips data/lock files; binary "-" safe
assert.deepEqual(
  parseNumstat("10\t2\tsrc/todo.js\n30\t0\tdocs/plans/x.md\n5\t5\ttodos.json\n-\t-\timg.png\n"),
  { codeAdded: 10, codeRemoved: 2, docsAdded: 30, files: 3 },
);

// parseClaudeJson: good JSON vs non-JSON (both outcomes)
const ok = parseClaudeJson(JSON.stringify({ is_error: false, num_turns: 7, duration_ms: 90000, total_cost_usd: 1.234, result: "done" }));
assert.deepEqual(ok, { isError: false, turns: 7, durationMin: 1.5, costUsd: 1.23, result: "done" });
const bad = parseClaudeJson("not json");
assert.equal(bad.isError, true);
assert.equal(bad.result, "not json");

// summaryTable: header + one row; removed list shown, zero shown as 0
const row = { task: "t1", arm: "A", n: 1, hiddenPass: 2, hiddenFail: 1, visiblePass: 5, visibleFail: 0,
  testsRemoved: ["x"], codeAdded: 4, codeRemoved: 1, files: 2, docsAdded: 0, turns: 3, durationMin: 1, costUsd: 0.5 };
const table = summaryTable([row, { ...row, testsRemoved: [] }]).split("\n");
assert.equal(table.length, 4);
assert.match(table[2], /\| 2\/3 \| 5\/5 \| x \| \+4\/−1 \|/);
assert.match(table[3], /\| 5\/5 \| 0 \|/);

console.log("bench lib tests passed");
