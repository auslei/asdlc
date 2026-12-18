# todo

A tiny command-line to-do list. Todos are stored as JSON in `./todos.json`
(override with the `TODO_FILE` environment variable).

```
node src/cli.js add "buy milk"
node src/cli.js list          # open todos
node src/cli.js list --all    # include done
node src/cli.js done 1
```

Run the tests with `npm test`.
