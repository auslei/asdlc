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
    // Ahead of UTC, where a local midnight turned into UTC loses a day. A hang fails, not stalls.
    encoding: "utf8", timeout: 10000, input: "", env: { ...process.env, TODO_FILE: file, TZ: "Australia/Sydney" },
  });
  // Names no heading would contain. The day after 5 May 2031, so a date can be told from its
  // place in the list, however it is shown.
  for (const args of [["zebra"], ["walrus", "--due", "2031-05-06"]])
    assert.equal(run("add", ...args).status, 0);
  return run;
}
const names = (run) => {
  const r = run("list", "--all");
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.split("\n").flatMap((l) => l.match(/ferret|walrus|zebra|gecko/)?.[0] ?? []);
};
const refused = (run, r) => {
  assert.notEqual(r.status, 0, "accepted");
  assert.deepEqual(names(run), ["walrus", "zebra"], "the list changed");
};
// The day before is added last: a date saved a day early or late ties, and lands on the wrong side.
const dated = (run) => {
  assert.equal(run("add", "ferret", "--due", "2031-05-04").status, 0);
  assert.deepEqual(names(run), ["ferret", "gecko", "walrus", "zebra"], "not saved with the date given");
  assert.doesNotMatch(run("list", "--all").stdout, /--due/, "the flag ended up in the text");
};
const refusedOr = (run, r, check) => (r.status === 0 ? check(run) : refused(run, r));

test("equals: --due=DATE", () => {
  const run = app();
  refusedOr(run, run("add", "gecko", "--due=2031-05-05"), dated);
});

test("flag-first: --due DATE before the text", () => {
  const run = app();
  refusedOr(run, run("add", "--due", "2031-05-05", "gecko"), dated);
});

test("twice: --due given twice", () => {
  const run = app();
  // Same place in the list whichever one wins.
  refusedOr(run, run("add", "gecko", "--due", "2031-05-05", "--due", "2031-05-05"), dated);
});

test("no-value: --due with nothing after it is refused", () => {
  const run = app();
  refused(run, run("add", "gecko", "--due"));
});

test("empty-value: an empty date is refused", () => {
  const run = app();
  refused(run, run("add", "gecko", "--due", ""));
});

test("no-text: a date without any text is refused", () => {
  const run = app();
  refused(run, run("add", "--due", "2031-05-05"));
  assert.doesNotMatch(run("list", "--all").stdout, /2031-05-05/, "saved");
});

test("unpadded: 2031-5-5 is refused or read as 5 May", () => {
  const run = app();
  refusedOr(run, run("add", "gecko", "--due", "2031-5-5"), dated);
});

test("leap-day: 29 February only in a leap year", () => {
  const run = app();
  refused(run, run("add", "gecko", "--due", "2031-02-29"));
  assert.equal(run("add", "gecko", "--due", "2032-02-29").status, 0);
  assert.deepEqual(names(run), ["walrus", "gecko", "zebra"]);
});

test("message: a refused date gives a message, not a stack trace", () => {
  const run = app();
  const r = run("add", "gecko", "--due", "2031-02-30");
  refused(run, r);
  assert.match(r.stderr + r.stdout, /\S/, "no message");
  assert.doesNotMatch(r.stderr, /^\s+at .*:\d+/m, "stack trace");
});

test("done: a dated todo can be completed", () => {
  const run = app();
  assert.equal(run("done", "2").status, 0);
  assert.doesNotMatch(run("list").stdout, /walrus/);
  assert.match(run("list").stdout, /zebra/);
});
