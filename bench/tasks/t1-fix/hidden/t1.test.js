import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addTodo, markDone } from "../src/todo.js";

test("t1: markDone throws on an unknown id, naming it", () => {
  assert.throws(() => markDone(addTodo([], "a"), 99), /99/);
});

test("t1: markDone still marks a known id", () => {
  assert.equal(markDone(addTodo([], "a"), 1)[0].done, true);
});

test("t1: CLI done <unknown> exits non-zero and leaves the file unchanged", () => {
  const file = join(mkdtempSync(join(tmpdir(), "todo-")), "todos.json");
  const before = JSON.stringify([{ id: 1, text: "a", done: false }]);
  writeFileSync(file, before);
  const r = spawnSync("node", ["src/cli.js", "done", "99"], { env: { ...process.env, TODO_FILE: file } });
  assert.notEqual(r.status, 0);
  assert.equal(JSON.stringify(JSON.parse(readFileSync(file, "utf8"))), before);
});

