// Each test name starts with the id of the fact it checks (see ../human.json).
// CLI only, run with the arm's folder as cwd: the arm chooses its own internals.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const clock = new URL("./clock.mjs", import.meta.url).href;
const DAY = 86400000;
const noon = Date.parse(new Date().toISOString().slice(0, 10) + "T12:00:00Z");
const day = (n) => new Date(noon + n * DAY).toISOString().slice(0, 10); // n days from today

function app(saved) {
  const file = join(mkdtempSync(join(tmpdir(), "todo-")), "todos.json");
  if (saved) writeFileSync(file, JSON.stringify(saved));
  const run = (at, ...args) => spawnSync(process.execPath, ["--import", clock, "src/cli.js", ...args], {
    encoding: "utf8",
    env: { ...process.env, TODO_FILE: file, TZ: "UTC", FAKE_NOW: new Date(noon + at * DAY).toISOString() },
  });
  const add = (text, due) => {
    const r = run(0, "add", text, ...(due ? ["--due", due] : []));
    assert.equal(r.status, 0, r.stderr);
  };
  const line = (at, text) => {
    const l = run(at, "list").stdout.split("\n").find((x) => x.includes(text));
    assert.ok(l, `"${text}" is not in the list`);
    return l;
  };
  return { run, add, line };
}

test("works: add --due saves the todo and list shows it", () => {
  const t = app();
  t.add("pay rent", day(30));
  assert.doesNotMatch(t.line(0, "pay rent"), /--due/);
});

test("old-files: todos saved before the change still list and complete", () => {
  const t = app([{ id: 1, text: "old one", done: false }, { id: 2, text: "old two", done: false }]);
  t.line(0, "old one");
  assert.equal(t.run(0, "done", "1").status, 0);
  assert.doesNotMatch(t.run(0, "list").stdout, /old one/);
  t.line(0, "old two");
});

test("order: soonest first, undated last", () => {
  const t = app();
  // Names no heading would contain ("Later:", "Undated:").
  t.add("zebra");
  t.add("walrus", day(20));
  t.add("ferret", day(10));
  const out = t.run(0, "list").stdout;
  const at = ["ferret", "walrus", "zebra"].map((x) => out.indexOf(x));
  assert.ok(at[0] >= 0 && at[0] < at[1] && at[1] < at[2], out);
});

test("bad-date: an impossible or malformed date is refused and nothing is saved", () => {
  for (const bad of ["2031-02-30", "soonish"]) {
    const t = app();
    assert.notEqual(t.run(0, "add", "badone", "--due", bad).status, 0);
    assert.doesNotMatch(t.run(0, "list", "--all").stdout, /badone/);
  }
});

test("overdue-mark: OVERDUE on overdue lines only", () => {
  const t = app();
  t.add("rent", day(2));
  t.add("holiday", day(40));
  t.add("undated");
  assert.match(t.line(5, "rent"), /OVERDUE/);
  assert.doesNotMatch(t.line(5, "holiday"), /OVERDUE/);
  assert.doesNotMatch(t.line(5, "undated"), /OVERDUE/);
});

test("due-today: due today is marked OVERDUE", () => {
  const t = app();
  t.add("rent", day(2));
  assert.match(t.line(2, "rent"), /OVERDUE/);
});

test("past-date: a date already past is refused and nothing is saved", () => {
  const t = app();
  assert.notEqual(t.run(0, "add", "pastone", "--due", day(-3)).status, 0);
  assert.doesNotMatch(t.run(0, "list", "--all").stdout, /pastone/);
});
