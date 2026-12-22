#!/usr/bin/env node
// Acceptance tests for attribution (docs/plans/attribution-20261218.md). Run: node scripts/test-attribution.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mergeBlock, removeBlock } from "./merge.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const SOURCE = "<!-- asdlc by Anthony Sun (anthonysun.ai) · MIT · https://github.com/auslei/asdlc -->";
const count = (text, s) => text.split(s).length - 1;

// 1. Every installed block carries the source line exactly once — first install and re-install.
let t = mergeBlock("# My project\n", "a", "Alpha");
assert.equal(count(t, SOURCE), 1, "first install adds the source line once");
t = mergeBlock(t, "a", "Alpha v2");
assert.equal(count(t, SOURCE), 1, "re-install keeps exactly one source line");
t = mergeBlock(t, "b", "Beta");
assert.equal(count(t, SOURCE), 2, "one source line per block");
const blockA = t.match(/<!-- asdlc:a START -->[\s\S]*?<!-- asdlc:a END -->/)[0];
assert.ok(blockA.includes(SOURCE), "source line sits inside the block");

// 2. Uninstall strips the whole block, source line included.
t = removeBlock(t, "a");
assert.equal(count(t, SOURCE), 1, "removing a block removes its source line");
assert.ok(t.startsWith("# My project"), "user content untouched");

// 3. Agent and skill files end with the source line (they are copied as is, not merged).
const copied = JSON.parse(read("manifest.json")).modules.filter((m) => m.type === "agent" || m.type === "skill");
assert.ok(copied.some((m) => m.type === "agent") && copied.some((m) => m.type === "skill"), "manifest has agents and skills");
for (const m of copied) {
  const file = m.type === "skill" ? `${m.source}/SKILL.md` : m.source;
  assert.ok(read(file).trimEnd().endsWith(SOURCE), `${file} ends with the source line`);
}

// 4. CITATION.cff has the keys GitHub needs, crediting Anthony Sun.
const cff = read("CITATION.cff");
for (const key of ["cff-version:", "message:", "title:", "authors:", "repository-code:", "url:", "license: MIT"])
  assert.ok(cff.includes(key), `CITATION.cff has ${key}`);
assert.match(cff, /family-names: "?Sun"?/);
assert.match(cff, /given-names: "?Anthony"?/);
assert.match(cff, /url: "?https:\/\/anthonysun\.ai/);

// 5. README: "If you use it" section with a badge snippet; badge also shown near the top.
const readme = read("README.md");
const BADGE = "https://img.shields.io/badge/built%20with-asdlc-6d28d9";
assert.match(readme, /^## If you use it$/m);
assert.ok(readme.indexOf(BADGE) !== -1 && readme.indexOf(BADGE) < readme.indexOf("## Results at a glance"), "badge near the top");
const ifUse = readme.slice(readme.indexOf("## If you use it"));
assert.ok(ifUse.includes(BADGE) && ifUse.includes("CITATION.cff"), "section has badge snippet and citation");

// 6. Installer report points to it, in one line.
assert.match(read("AGENTS.md"), /If you use it/);

console.log("attribution acceptance tests passed");
