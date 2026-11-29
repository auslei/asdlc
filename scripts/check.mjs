#!/usr/bin/env node
// Validates manifest.json against the files on disk. Run: node scripts/check.mjs
// Checks: required fields, unique ids, every source exists, requires resolve,
// rules are portable-sane, and no orphan payload files (a file with no manifest entry).
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
const errors = [];

const TYPES = ["rule", "agent", "command", "skill"];
const SCOPES = ["project", "global"];

const ids = new Set();
for (const m of manifest.modules) {
  if (ids.has(m.id)) errors.push(`duplicate id: ${m.id}`);
  ids.add(m.id);
}

for (const m of manifest.modules) {
  const tag = m.id ?? "(no id)";
  for (const f of ["id", "type", "title", "description", "source", "defaultScope"])
    if (!m[f]) errors.push(`${tag}: missing field "${f}"`);

  if (m.type && !TYPES.includes(m.type)) errors.push(`${tag}: unknown type: ${m.type}`);
  if (m.defaultScope && !SCOPES.includes(m.defaultScope))
    errors.push(`${tag}: bad defaultScope: ${m.defaultScope} (want project|global)`);
  if (m.portable !== undefined && typeof m.portable !== "boolean")
    errors.push(`${tag}: portable must be true/false`);

  if (m.source && !existsSync(join(root, m.source)))
    errors.push(`${tag}: source not found: ${m.source}`);

  for (const dep of m.requires ?? [])
    if (!ids.has(dep)) errors.push(`${tag}: requires unknown module: ${dep}`);
  for (const dep of m.recommends ?? [])
    if (!ids.has(dep)) errors.push(`${tag}: recommends unknown module: ${dep}`);

  // a non-portable rule can never reach other tools — almost certainly a mistake
  if (m.type === "rule" && m.portable === false)
    errors.push(`${tag}: rule marked portable:false (rules must emit to an instructions file)`);
}

// Orphan check: every file under a payload dir must be a manifest source.
// Immediate children only (rules/x.md, agents/x.md, commands/x.md, skills/<dir>/).
const referenced = new Set(manifest.modules.map((m) => m.source));
for (const dir of ["rules", "agents", "commands", "skills"]) {
  const p = join(root, dir);
  if (!existsSync(p)) continue;
  for (const entry of readdirSync(p)) {
    if (entry === "README.md" || entry.startsWith(".")) continue; // placeholders/hidden
    const rel = `${dir}/${entry}`;
    if (!referenced.has(rel)) errors.push(`orphan: ${rel} has no manifest entry`);
  }
}

if (errors.length) {
  console.error("manifest check FAILED:");
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}
console.log(`manifest OK: ${manifest.modules.length} modules, ${ids.size} unique ids, no orphans`);
