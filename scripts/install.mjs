#!/usr/bin/env node
// The install, done the same way every time. The agent decides what, where, and whether
// existing content clashes (see AGENTS.md); this does everything mechanical.
//
//   node scripts/install.mjs --global | --project <path>  [ids…]  [--all] [--dry-run] [--replace]
//
//   (no ids)    the core set: every module without "optional": true, plus what it requires
//               and recommends, plus any optional module already installed in the target
//   ids…        only those modules, plus what they require and recommend
//   --all       the core set and every optional module
//   --dry-run   write nothing; print the plan and the content outside asdlc markers
//   --replace   "back up and replace": the new CLAUDE.md holds only asdlc blocks
//
// Rules merge into CLAUDE.md as marked blocks (merge.mjs); agents, commands and skills are
// copied. Retired rule blocks are stripped and retired skill directories deleted. A
// CLAUDE.md that is about to change is backed up first, as CLAUDE.md.bak-<timestamp>.
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mergeBlock, removeBlock } from "./merge.mjs";

const here = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIRS = { agent: "agents", command: "commands", skill: "skills" };
const hasBlock = (text, id) => text.includes(`<!-- asdlc:${id} START -->`);
// What the user wrote themselves: everything outside asdlc markers.
export const unmanaged = (text) => text.replace(/<!-- asdlc:([\w-]+) START -->[\s\S]*?<!-- asdlc:\1 END -->/g, "").trim();
const isAsdlcRepo = (dir) => existsSync(join(dir, "manifest.json")) && existsSync(join(dir, "AGENTS.md")) && existsSync(join(dir, "scripts", "merge.mjs"));

// Installs from the asdlc checkout at `root` into a scope. Returns the lines it would print.
// Throws on a bad request. `configDir` is the Claude config directory (~/.claude).
export function install({ root = here, scope, target, ids = [], all = false, dryRun = false, replace = false,
  configDir = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude") } = {}) {
  if (scope !== "global" && scope !== "project") throw new Error("say where: --global or --project <path>");
  const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
  const byId = new Map(manifest.modules.map((m) => [m.id, m]));
  let base = configDir, claudeMd = join(configDir, "CLAUDE.md");
  if (scope === "project") {
    if (!target) throw new Error("--project needs a path");
    target = resolve(target);
    if (!existsSync(target) || !statSync(target).isDirectory()) throw new Error(`not a directory: ${target}`);
    if (isAsdlcRepo(target)) throw new Error(`${target} is the asdlc repo itself — name the project to install into`);
    base = join(target, ".claude");
    claudeMd = join(target, "CLAUDE.md");
  }
  const dest = (m) => join(base, DIRS[m.type], basename(m.source));
  const before = existsSync(claudeMd) ? readFileSync(claudeMd, "utf8") : "";

  // What to install.
  for (const id of ids) if (!byId.has(id)) throw new Error(`unknown module: ${id}`);
  const chosen = new Set(ids.length ? ids : manifest.modules.filter((m) => all || !m.optional).map((m) => m.id));
  // Refresh what is already there: everything installed when no ids are named; and under
  // --replace every installed rule, or rebuilding the file would drop its block.
  const refreshed = [];
  for (const m of manifest.modules) {
    const present = m.type === "rule" ? hasBlock(before, m.id) : existsSync(dest(m));
    if (!chosen.has(m.id) && present && (!ids.length || (replace && m.type === "rule"))) { chosen.add(m.id); refreshed.push(m.id); }
  }
  const pulled = [];
  for (const id of chosen)
    for (const dep of [...(byId.get(id).requires ?? []), ...(byId.get(id).recommends ?? [])])
      if (!chosen.has(dep)) { chosen.add(dep); pulled.push(dep); } // a Set visits ids added mid-loop
  const modules = manifest.modules.filter((m) => chosen.has(m.id));
  // Check everything before the first write, so a bad request changes nothing.
  for (const m of modules) {
    const src = join(root, m.source);
    if (!existsSync(src)) throw new Error(`${m.id}: source not found: ${src}`);
    // If the folder we copy into is really the checkout's own (say .claude/skills is a
    // symlink to it), replacing a module there would delete its source. A link to one
    // module is fine: the link is removed and a copy takes its place.
    if (m.type === "rule") continue;
    const into = dirname(dest(m));
    if (existsSync(into) && realpathSync(into) === realpathSync(dirname(src)))
      throw new Error(`${into} is the asdlc checkout's own ${dirname(m.source)}/ folder (a symlink?) — installing would overwrite the source`);
  }

  // CLAUDE.md: merge rules, strip retired blocks.
  const out = [];
  const say = (line) => out.push(line);
  const mine = unmanaged(before);
  let after = replace ? "" : before;
  for (const m of modules.filter((m) => m.type === "rule")) after = mergeBlock(after, m.id, readFileSync(join(root, m.source), "utf8"));
  const stripped = [], stuck = [];
  for (const id of (manifest.retired ?? []).filter((id) => hasBlock(before, id))) {
    let next = removeBlock(after, id);
    if (replace || next !== after) stripped.push(id); else stuck.push(id); // stuck: a START marker with no END
    while (next !== after) { after = next; next = removeBlock(after, id); } // a block pasted twice goes in one run
  }

  say(`${dryRun ? "Dry run — nothing written. Would install" : "Installed"} into ${scope === "global" ? configDir : target} (${scope}):`);
  for (const m of modules.filter((m) => m.type === "rule")) say(`  rule     ${m.id} → ${claudeMd}`);
  if (after === before) say(`  (${claudeMd} already up to date)`);
  for (const id of stripped) say(`  removed  retired rule block ${id}`);
  for (const id of stuck) say(`  WARNING  retired rule block ${id} has a START marker but no END — remove it by hand`);

  // Files first — agents, commands, skills — and CLAUDE.md last, so the rules never name
  // a skill that failed to copy.
  for (const m of modules.filter((m) => m.type !== "rule")) {
    if (!dryRun) {
      mkdirSync(dirname(dest(m)), { recursive: true });
      rmSync(dest(m), { recursive: true, force: true }); // drops files a skill no longer ships, and a link left by a dev setup
      cpSync(join(root, m.source), dest(m), { recursive: true });
    }
    say(`  ${m.type.padEnd(8)} ${m.id} → ${dest(m)}`);
  }
  for (const id of manifest.retiredSkills ?? []) {
    const old = join(base, "skills", id);
    if (!existsSync(old)) continue;
    if (!dryRun) rmSync(old, { recursive: true, force: true });
    say(`  removed  retired skill ${id} (${old})`);
  }

  if (after !== before && !dryRun) {
    if (before) {
      const base = `${claudeMd}.bak-${new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14)}`;
      let bak = base;
      for (let n = 1; existsSync(bak); n++) bak = `${base}-${n}`; // never clobber a backup
      copyFileSync(claudeMd, bak);
      say(`  backup   ${bak}`);
    }
    mkdirSync(dirname(claudeMd), { recursive: true });
    writeFileSync(claudeMd, after);
  }

  if (pulled.length) say(`Pulled in (required or recommended): ${pulled.join(", ")}`);
  if (refreshed.length) say(`Refreshed, because already installed: ${refreshed.join(", ")}`);
  if (replace && mine) say(`Replaced: your own content is in the backup, not in the new file.`);
  else if (mine) say(`Kept ${mine.split("\n").length} line(s) of your own content outside the asdlc markers.`);
  if (dryRun && mine) say(`\n--- content outside asdlc markers in ${claudeMd} (check it for clashes) ---\n${mine}\n--- end ---`);

  // A project install never touches the global scope — but leftovers there still load.
  if (scope === "project") {
    const globalMd = join(configDir, "CLAUDE.md");
    const text = existsSync(globalMd) ? readFileSync(globalMd, "utf8") : "";
    const left = [
      ...(manifest.retired ?? []).filter((id) => hasBlock(text, id)).map((id) => `rule block ${id}`),
      ...(manifest.retiredSkills ?? []).filter((id) => existsSync(join(configDir, "skills", id))).map((id) => `skill ${id}`),
    ];
    if (left.length) say(`Note: the global scope (${configDir}) still holds retired ${left.join(", ")}. They load in every session. A global re-install clears them: node scripts/install.mjs --global`);
  }
  return out;
}

// --- CLI (skipped when imported) ---
const isMain = () => { try { return fileURLToPath(import.meta.url) === realpathSync(process.argv[1]); } catch { return false; } };
if (isMain()) {
  const args = process.argv.slice(2);
  const flag = (name) => { const i = args.indexOf(name); if (i === -1) return false; args.splice(i, 1); return true; };
  const opts = { all: flag("--all"), dryRun: flag("--dry-run"), replace: flag("--replace") };
  if (flag("--global")) opts.scope = "global";
  const p = args.indexOf("--project");
  if (p !== -1) { opts.scope = opts.scope ? "both" : "project"; opts.target = args[p + 1]; args.splice(p, 2); }
  const bad = args.find((a) => a.startsWith("--"));
  try {
    if (bad) throw new Error(`unknown option: ${bad}`);
    console.log(install({ ...opts, ids: args }).join("\n"));
  } catch (e) {
    console.error(`install: ${e.message}`);
    console.error("usage: install.mjs --global | --project <path>  [ids…]  [--all] [--dry-run] [--replace]");
    process.exit(1);
  }
}
