import { test } from "node:test";
import assert from "node:assert/strict";
import { addTodo, markDone, listTodos } from "../src/todo.js";

test("addTodo assigns increasing ids", () => {
  const todos = addTodo(addTodo([], "a"), "b");
  assert.deepEqual(todos.map((t) => t.id), [1, 2]);
});

test("addTodo rejects empty text", () => {
  assert.throws(() => addTodo([], "  "));
});

test("markDone marks the matching todo", () => {
  const todos = markDone(addTodo([], "a"), 1);
  assert.equal(todos[0].done, true);
});

test("markDone ignores an unknown id", () => {
  const todos = addTodo([], "a");
  assert.deepEqual(markDone(todos, 99), todos);
});

test("listTodos hides done items unless all", () => {
  const todos = markDone(addTodo(addTodo([], "a"), "b"), 1);
  assert.equal(listTodos(todos).length, 1);
  assert.equal(listTodos(todos, { all: true }).length, 2);
});
