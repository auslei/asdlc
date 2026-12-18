Add optional due dates to todos.

- `addTodo(todos, text, { due })` — `due` is an optional `YYYY-MM-DD` string stored on the
  todo as `due`. Reject a malformed or impossible date (e.g. `2026-02-30`) by throwing.
- `listOverdue(todos, today)` — exported from `src/todo.js`; `today` is a `YYYY-MM-DD`
  string. Returns the todos that are not done and whose due date is strictly before
  `today`, oldest due date first.
- CLI: `todo add "pay rent" --due 2026-12-31` and `todo list --overdue`.
