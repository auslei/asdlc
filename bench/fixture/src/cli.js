#!/usr/bin/env node
import { addTodo, markDone, listTodos } from "./todo.js";
import { load, save } from "./store.js";

const [cmd, ...args] = process.argv.slice(2);

switch (cmd) {
  case "add":
    save(addTodo(load(), args.join(" ")));
    break;
  case "done":
    save(markDone(load(), Number(args[0])));
    break;
  case "list":
    for (const t of listTodos(load(), { all: args.includes("--all") }))
      console.log(`${t.id}. [${t.done ? "x" : " "}] ${t.text}`);
    break;
  default:
    console.error("usage: todo add <text> | list [--all] | done <id>");
    process.exit(1);
}
