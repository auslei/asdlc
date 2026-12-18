import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as todo from "../src/todo.js";

const { addTodo, markDone } = todo;

test("t2: addTodo stores an optional due date", () => {
  assert.equal(addTodo([], "a", { due: "2026-01-15" })[0].due, "2026-01-15");
  assert.equal(addTodo([], "a")[0].due ?? undefined, undefined);
});

test("t2: addTodo rejects malformed and impossible dates", () => {
  assert.throws(() => addTodo([], "a", { due: "15/01/2026" }));
  assert.throws(() => addTodo([], "a", { due: "2026-02-30" }));
});

test("t2: listOverdue returns open, strictly-past todos, oldest first", () => {
  let t = [];
  t = addTodo(t, "later", { due: "2026-03-01" });   // 1 overdue
  t = addTodo(t, "earlier", { due: "2026-01-01" }); // 2 overdue
  t = addTodo(t, "today", { due: "2026-06-01" });   // 3 due today, not overdue
  t = addTodo(t, "nodue");                           // 4
  t = addTodo(t, "done", { due: "2025-01-01" });    // 5 done
  t = markDone(t, 5);
  assert.deepEqual(todo.listOverdue(t, "2026-06-01").map((x) => x.id), [2, 1]);
});

test("t2: CLI add --due and list --overdue", () => {
  const file = join(mkdtempSync(join(tmpdir(), "todo-")), "todos.json");
  const env = { ...process.env, TODO_FILE: file };
  const run = (...a) => spawnSync("node", ["src/cli.js", ...a], { env, encoding: "utf8" });
  assert.equal(run("add", "old", "--due", "2000-01-01").status, 0);
  assert.equal(run("add", "future", "--due", "2999-01-01").status, 0);
  const saved = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(saved[0].text, "old");
  assert.equal(saved[0].due, "2000-01-01");
  const out = run("list", "--overdue").stdout;
  assert.match(out, /old/);
  assert.doesNotMatch(out, /future/);
});
