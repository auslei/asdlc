#!/usr/bin/env node
// Validates manifest.json against the files on disk. Run: node scripts/check.mjs
// Checks: unique ids, every source exists, requires resolve, rules are portable-sane.
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
const errors = [];

const ids = new Set();
for (const m of manifest.modules) {
  if (ids.has(m.id)) errors.push(`duplicate id: ${m.id}`);
  ids.add(m.id);
}
for (const m of manifest.modules) {
  if (!m.source) errors.push(`${m.id}: missing source`);
  else if (!existsSync(join(root, m.source))) errors.push(`${m.id}: source not found: ${m.source}`);
  for (const dep of m.requires ?? []) {
    if (!ids.has(dep)) errors.push(`${m.id}: requires unknown module: ${dep}`);
  }
  if (!["rule", "agent", "command", "skill"].includes(m.type))
    errors.push(`${m.id}: unknown type: ${m.type}`);
  // a non-portable rule can never reach other tools — almost certainly a mistake
  if (m.type === "rule" && m.portable === false)
    errors.push(`${m.id}: rule marked portable:false (rules must emit to AGENTS.md)`);
}

if (errors.length) {
  console.error("manifest check FAILED:");
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}
console.log(`manifest OK: ${manifest.modules.length} modules, ${ids.size} unique ids`);
