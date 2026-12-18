import { readFileSync, writeFileSync, existsSync } from "node:fs";

const file = () => process.env.TODO_FILE || "todos.json";

export function load() {
  return existsSync(file()) ? JSON.parse(readFileSync(file(), "utf8")) : [];
}

export function save(todos) {
  writeFileSync(file(), JSON.stringify(todos, null, 2) + "\n");
}
