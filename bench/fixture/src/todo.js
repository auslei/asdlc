// Pure functions over an array of todos: { id, text, done }.

export function addTodo(todos, text) {
  if (typeof text !== "string" || !text.trim()) throw new Error("text is required");
  const id = todos.reduce((max, t) => Math.max(max, t.id), 0) + 1;
  return [...todos, { id, text: text.trim(), done: false }];
}

export function markDone(todos, id) {
  return todos.map((t) => (t.id === id ? { ...t, done: true } : t));
}

export function listTodos(todos, { all = false } = {}) {
  return all ? todos : todos.filter((t) => !t.done);
}
