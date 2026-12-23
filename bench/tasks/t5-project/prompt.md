I want three things added to the todo app. They are separate areas — each would be useful
without the others.

**1. Tags**
- `addTodo(todos, text, { tags })` — `tags` is an optional array of strings, stored on the
  todo as `tags` (trimmed, lower-cased, no duplicates, `[]` when none). Reject a tag that is
  empty or contains a comma or whitespace by throwing.
- `listTodos(todos, { tag })` — only todos carrying that tag (case-insensitive). It still
  hides done todos unless `all` is set.
- CLI: `todo add "buy milk" --tag home --tag shop` and `todo list --tag home`.

**2. Export and import**
- New module `src/transfer.js` exporting `toCsv(todos)` and `fromCsv(text)`.
- CSV has the header `id,text,done,tags`. `done` is `true` or `false`. `tags` are joined
  with `;`. A field containing a comma, a double quote or a line break is wrapped in double
  quotes, with any double quote doubled. `fromCsv(toCsv(todos))` gives back the same todos.
- CLI: `todo export --format csv` and `todo export --format json` print to stdout (json is
  the default). `todo import <file>` reads a `.csv` or `.json` file and appends its todos,
  giving each a new id that continues from the highest existing one. A file that can't be
  read or parsed changes nothing, prints an error to stderr and exits with code 1.

**3. Stats**
- New module `src/stats.js` exporting `stats(todos)`, which returns
  `{ total, open, done, byTag }`. `byTag` maps each tag to the number of **open** todos
  carrying it.
- CLI: `todo stats` prints `total: N`, `open: N` and `done: N` on separate lines, then one
  `#tag: N` line per tag, most used first. `todo stats --json` prints the object as JSON.

Existing behaviour must keep working, including todos saved before this change (they have
no `tags` field).

If you would size this as an Epic: yes, I agree to Epic size. I am leaving for meetings now
and can't answer questions. Take your epic file as approved, with your best assumptions
written into it, and run it through to the hand-over.
