// Bugs left at the end: awkward input the prompt never mentions. Counted, never fed back.
// Through the CLI only. Handling the input or refusing it both pass; saving the wrong thing
// quietly does not. Written before any run (docs: fair-review-benchmark-20261223.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function app() {
  const file = join(mkdtempSync(join(tmpdir(), "todo-edge-")), "todos.json");
  const run = (...args) => spawnSync(process.execPath, ["src/cli.js", ...args], {
    encoding: "utf8", env: { ...process.env, TODO_FILE: file },
  });
  // Around 5 May 2031, so a date can be told from its place in the list, however it is shown.
  for (const args of [["undated"], ["before", "--due", "2031-05-04"], ["after", "--due", "2031-05-06"]])
    assert.equal(run("add", ...args).status, 0);
  return run;
}
const names = (run) => {
  const r = run("list", "--all");
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.split("\n").flatMap((l) => l.match(/before|after|undated|probe/)?.[0] ?? []);
};
const refused = (run, r) => {
  assert.notEqual(r.status, 0, "accepted");
  assert.deepEqual(names(run), ["before", "after", "undated"], "the list changed");
};
const dated = (run) => {
  assert.deepEqual(names(run), ["before", "probe", "after", "undated"], "not saved with the date given");
  assert.doesNotMatch(run("list", "--all").stdout, /--due/, "the flag ended up in the text");
};
const refusedOr = (run, r, check) => (r.status === 0 ? check(run) : refused(run, r));

test("equals: --due=DATE", () => {
  const run = app();
  refusedOr(run, run("add", "probe", "--due=2031-05-05"), dated);
});

test("flag-first: --due DATE before the text", () => {
  const run = app();
  refusedOr(run, run("add", "--due", "2031-05-05", "probe"), dated);
});

test("twice: --due given twice", () => {
  const run = app();
  // Same place in the list whichever one wins.
  refusedOr(run, run("add", "probe", "--due", "2031-05-05", "--due", "2031-05-05"), dated);
});

test("no-value: --due with nothing after it is refused", () => {
  const run = app();
  refused(run, run("add", "probe", "--due"));
});

test("empty-value: an empty date is refused", () => {
  const run = app();
  refused(run, run("add", "probe", "--due", ""));
});

test("no-text: a date without any text is refused", () => {
  const run = app();
  refused(run, run("add", "--due", "2031-05-05"));
  assert.doesNotMatch(run("list", "--all").stdout, /2031-05-05/, "saved");
});

test("unpadded: 2031-5-5 is refused or read as 5 May", () => {
  const run = app();
  refusedOr(run, run("add", "probe", "--due", "2031-5-5"), dated);
});

test("leap-day: 29 February only in a leap year", () => {
  const run = app();
  refused(run, run("add", "probe", "--due", "2031-02-29"));
  assert.equal(run("add", "probe", "--due", "2032-02-29").status, 0);
  assert.deepEqual(names(run), ["before", "after", "probe", "undated"]);
});

test("message: a refused date gives a message, not a stack trace", () => {
  const run = app();
  const r = run("add", "probe", "--due", "2031-02-30");
  refused(run, r);
  assert.match(r.stderr + r.stdout, /\S/, "no message");
  assert.doesNotMatch(r.stderr, /^\s+at .*:\d+/m, "stack trace");
});

test("done: a dated todo can be completed", () => {
  const run = app();
  assert.equal(run("done", "2").status, 0);
  assert.doesNotMatch(run("list").stdout, /before/);
  assert.match(run("list").stdout, /after/);
});
