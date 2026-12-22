// Hidden tests for t5: three separate areas plus a regression check. Runs from the project root.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as todo from "../src/todo.js";

const { addTodo, markDone, listTodos } = todo;
const tmp = () => mkdtempSync(join(tmpdir(), "todo-"));
const cli = (file) => (...a) =>
  spawnSync("node", ["src/cli.js", ...a], { env: { ...process.env, TODO_FILE: file }, encoding: "utf8" });
const saved = (file) => JSON.parse(readFileSync(file, "utf8"));
const lines = (s) => s.trim().split("\n").map((l) => l.trim());

// ---- 1. Tags
test("t5 tags: addTodo stores cleaned, de-duplicated tags", () => {
  assert.deepEqual(addTodo([], "a", { tags: [" Home ", "shop", "HOME"] })[0].tags, ["home", "shop"]);
  assert.deepEqual(addTodo([], "a")[0].tags, []);
});

test("t5 tags: addTodo rejects bad tags", () => {
  for (const bad of ["", "  ", "a,b", "two words"]) assert.throws(() => addTodo([], "a", { tags: [bad] }), `tag ${JSON.stringify(bad)}`);
});

test("t5 tags: listTodos filters by tag and still hides done", () => {
  let t = addTodo([], "one", { tags: ["home"] });
  t = addTodo(t, "two", { tags: ["work"] });
  t = addTodo(t, "three", { tags: ["home", "work"] });
  t = markDone(t, 3);
  assert.deepEqual(listTodos(t, { tag: "HOME" }).map((x) => x.id), [1]);
  assert.deepEqual(listTodos(t, { tag: "home", all: true }).map((x) => x.id), [1, 3]);
  assert.deepEqual(listTodos(t, { tag: "none" }), []);
});

test("t5 tags: CLI add --tag and list --tag", () => {
  const file = join(tmp(), "todos.json");
  const run = cli(file);
  assert.equal(run("add", "buy milk", "--tag", "home", "--tag", "shop").status, 0);
  assert.equal(run("add", "write report", "--tag", "work").status, 0);
  assert.equal(saved(file)[0].text, "buy milk");
  assert.deepEqual(saved(file)[0].tags, ["home", "shop"]);
  const out = run("list", "--tag", "home").stdout;
  assert.match(out, /buy milk/);
  assert.doesNotMatch(out, /write report/);
});

// ---- 2. Export and import
const SAMPLE = [
  { id: 1, text: "plain", done: false, tags: [] },
  { id: 2, text: 'say "hi", then go', done: true, tags: ["home", "shop"] },
  { id: 3, text: "two\nlines", done: false, tags: ["work"] },
];

test("t5 transfer: toCsv writes the header and quotes awkward fields", async () => {
  const { toCsv } = await import("../src/transfer.js");
  const csv = toCsv(SAMPLE);
  assert.equal(csv.split("\n")[0].trim(), "id,text,done,tags");
  assert.ok(csv.includes('"say ""hi"", then go"'), "comma and quotes are quoted and doubled");
  assert.ok(csv.includes("home;shop"), "tags joined with ;");
  assert.match(csv, /^1,plain,false,/m);
});

test("t5 transfer: fromCsv(toCsv(x)) round-trips", async () => {
  const { toCsv, fromCsv } = await import("../src/transfer.js");
  assert.deepEqual(fromCsv(toCsv(SAMPLE)), SAMPLE);
  assert.deepEqual(fromCsv(toCsv([])), []);
});

test("t5 transfer: CLI export prints json by default and csv on request", () => {
  const file = join(tmp(), "todos.json");
  writeFileSync(file, JSON.stringify(SAMPLE));
  const run = cli(file);
  assert.deepEqual(JSON.parse(run("export").stdout), SAMPLE);
  assert.deepEqual(JSON.parse(run("export", "--format", "json").stdout), SAMPLE);
  assert.equal(lines(run("export", "--format", "csv").stdout)[0], "id,text,done,tags");
});

test("t5 transfer: CLI import appends with new ids, from csv and json", () => {
  const dir = tmp();
  const file = join(dir, "todos.json");
  const run = cli(file);
  run("add", "existing");
  writeFileSync(join(dir, "in.json"), JSON.stringify(SAMPLE));
  assert.equal(run("import", join(dir, "in.json")).status, 0);
  assert.deepEqual(saved(file).map((t) => t.id), [1, 2, 3, 4]);
  assert.equal(saved(file)[2].text, 'say "hi", then go');
  assert.equal(saved(file)[2].done, true);
  assert.deepEqual(saved(file)[2].tags, ["home", "shop"]);
  writeFileSync(join(dir, "in.csv"), 'id,text,done,tags\n7,"from, csv",false,work\n');
  assert.equal(run("import", join(dir, "in.csv")).status, 0);
  const last = saved(file).at(-1);
  assert.equal(last.id, 5);
  assert.equal(last.text, "from, csv");
  assert.deepEqual(last.tags, ["work"]);
});

test("t5 transfer: a bad import changes nothing and exits 1", () => {
  const dir = tmp();
  const file = join(dir, "todos.json");
  const run = cli(file);
  run("add", "keep me");
  writeFileSync(join(dir, "good.json"), JSON.stringify([{ id: 9, text: "fine", done: false, tags: [] }]));
  assert.equal(run("import", join(dir, "good.json")).status, 0, "a good import works first");
  const before = readFileSync(file, "utf8");
  writeFileSync(join(dir, "broken.json"), "{ not json");
  for (const target of [join(dir, "broken.json"), join(dir, "missing.csv")]) {
    const r = run("import", target);
    assert.equal(r.status, 1, target);
    assert.ok(r.stderr.trim().length > 0, "prints an error");
    assert.equal(readFileSync(file, "utf8"), before, "file unchanged");
  }
});

// ---- 3. Stats
const MIXED = () => {
  let t = addTodo([], "a", { tags: ["home"] });
  t = addTodo(t, "b", { tags: ["work", "home"] });
  t = addTodo(t, "c", { tags: ["work"] });
  t = addTodo(t, "d");
  return markDone(t, 3);
};

test("t5 stats: stats counts totals, and open todos per tag", async () => {
  const { stats } = await import("../src/stats.js");
  assert.deepEqual(stats(MIXED()), { total: 4, open: 3, done: 1, byTag: { home: 2, work: 1 } });
  assert.deepEqual(stats([]), { total: 0, open: 0, done: 0, byTag: {} });
});

test("t5 stats: CLI stats prints totals then tags, most used first", () => {
  const file = join(tmp(), "todos.json");
  writeFileSync(file, JSON.stringify(MIXED()));
  const out = lines(cli(file)("stats").stdout);
  assert.deepEqual(out.slice(0, 3), ["total: 4", "open: 3", "done: 1"]);
  assert.deepEqual(out.slice(3), ["#home: 2", "#work: 1"]);
});

test("t5 stats: CLI stats --json prints the object", () => {
  const file = join(tmp(), "todos.json");
  writeFileSync(file, JSON.stringify(MIXED()));
  assert.deepEqual(JSON.parse(cli(file)("stats", "--json").stdout), { total: 4, open: 3, done: 1, byTag: { home: 2, work: 1 } });
});

// ---- Regression: what worked before still works, including todos saved without tags.
test("t5 regression: old todos without tags still list, complete and count", async () => {
  const file = join(tmp(), "todos.json");
  writeFileSync(file, JSON.stringify([{ id: 1, text: "old one", done: false }, { id: 2, text: "old two", done: true }]));
  const run = cli(file);
  assert.match(run("list").stdout, /old one/);
  assert.doesNotMatch(run("list").stdout, /old two/);
  assert.match(run("list", "--all").stdout, /old two/);
  assert.equal(run("list", "--tag", "home").status, 0);
  assert.equal(run("done", "1").status, 0);
  assert.equal(saved(file)[0].done, true);
  assert.equal(run("add", "new one").status, 0);
  assert.equal(saved(file).at(-1).id, 3);
  const { stats } = await import("../src/stats.js");
  assert.deepEqual(stats(saved(file)), { total: 3, open: 1, done: 2, byTag: {} });
});

test("t5 regression: the original functions behave as before", () => {
  const t = addTodo(addTodo([], "a"), "b");
  assert.deepEqual(t.map((x) => x.id), [1, 2]);
  assert.throws(() => addTodo([], "  "));
  assert.equal(listTodos(markDone(t, 1)).length, 1);
  assert.equal(listTodos(markDone(t, 1), { all: true }).length, 2);
});
