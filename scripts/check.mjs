#!/usr/bin/env node
// Validates manifest.json against the files on disk. Run: node scripts/check.mjs [manifest]
// (the optional path checks another manifest against this repo's files — used by tests)
// Checks: required fields, optional is boolean, unique ids, every source exists, requires/recommends
// resolve, no orphan payload files (a file with no manifest entry), and no retired rule or skill id still live.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(process.argv[2] ?? join(root, "manifest.json"), "utf8"));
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

  if ("optional" in m && typeof m.optional !== "boolean")
    errors.push(`${tag}: "optional" must be true or false`);

  if (m.source && !existsSync(join(root, m.source)))
    errors.push(`${tag}: source not found: ${m.source}`);

  for (const dep of m.requires ?? [])
    if (!ids.has(dep)) errors.push(`${tag}: requires unknown module: ${dep}`);
  for (const dep of m.recommends ?? [])
    if (!ids.has(dep)) errors.push(`${tag}: recommends unknown module: ${dep}`);
}

// Retired rule ids: the installer strips their old blocks, so none may still be a module.
if ("retired" in manifest && !Array.isArray(manifest.retired)) errors.push(`"retired" must be a list of ids`);
else for (const id of manifest.retired ?? []) {
  // The installer puts each id into a shell command, so it must be a plain name.
  if (typeof id !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(id)) errors.push(`retired id is not a plain name: ${JSON.stringify(id)}`);
  else if (ids.has(id)) errors.push(`retired id is still a live module: ${id}`);
}
// Retired skill ids: the installer deletes their old directory, so none may still be a module.
if ("retiredSkills" in manifest && !Array.isArray(manifest.retiredSkills)) errors.push(`"retiredSkills" must be a list of ids`);
else for (const id of manifest.retiredSkills ?? []) {
  // The installer deletes skills/<id>/, so an id must be a plain name — never a path.
  if (typeof id !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(id)) errors.push(`retired skill id is not a plain name: ${JSON.stringify(id)}`);
  else if (ids.has(id)) errors.push(`retired skill is still a live module: ${id}`);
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
