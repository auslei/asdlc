import { test } from "node:test";
import assert from "node:assert/strict";
import { addTodo, markDone, listTodos } from "../src/todo.js";

test("t3: existing behaviour still works", () => {
  const todos = markDone(addTodo(addTodo([], "a"), "b"), 1);
  assert.deepEqual(todos.map((t) => t.id), [1, 2]);
  assert.equal(listTodos(todos).length, 1);
  assert.equal(listTodos(todos, { all: true }).length, 2);
  assert.throws(() => addTodo([], " "));
});
