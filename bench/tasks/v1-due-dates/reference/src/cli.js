#!/usr/bin/env node
// Reference solution: proves the hidden tests can pass. Never shown to an arm.
import { addTodo, markDone, listTodos } from "./todo.js";
import { load, save } from "./store.js";

const [cmd, ...args] = process.argv.slice(2);
const today = new Date().toISOString().slice(0, 10);
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);

if (cmd === "add") {
  for (let k = args.length; k--;) if (args[k].startsWith("--due=")) args.splice(k, 1, "--due", args[k].slice(6));
  const i = args.indexOf("--due");
  const due = i < 0 ? undefined : args.splice(i, 2)[1];
  if (i >= 0 && (!isDate(due ?? "") || due < today || args.includes("--due"))) {
    console.error(`not a usable due date: ${due}`);
    process.exit(1);
  }
  const todos = addTodo(load(), args.join(" "));
  if (due) todos.at(-1).due = due;
  save(todos);
} else if (cmd === "done") {
  save(markDone(load(), Number(args[0])));
} else if (cmd === "list") {
  const key = (t) => t.due ?? "9999-99-99";
  for (const t of listTodos(load(), { all: args.includes("--all") }).sort((a, b) => key(a).localeCompare(key(b))))
    console.log(`${t.id}. [${t.done ? "x" : " "}] ${t.text}${t.due ? ` (${t.due})` : ""}${t.due <= today && !t.done ? " OVERDUE" : ""}`);
} else process.exit(1);
