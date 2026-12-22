#!/usr/bin/env node
// Plugin diet: lists enabled Claude Code plugins by always-on context cost and marks the
// ones that have never been used. Read-only. Run: node diet.mjs
//
// Sources: `claude plugin list --json` (what is enabled), `claude plugin details <id>`
// (projected always-on tokens, component counts), and the pluginUsage/skillUsage counters
// in ~/.claude.json. The counters are undocumented and partial (they move for skill use and
// some hooks, not for agents or MCP tools), so every read of them is best effort: when they are missing or malformed, or the plugin
// does more than provide skills, usage shows as "unknown" and the plugin is not marked.
import { execFile } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const FLOOR = 50; // tokens; plugins known to cost less (the built-ins) are noise
const CLAUDE = process.env.PLUGIN_DIET_CLAUDE || "claude";
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

/**
 * What `claude plugin details` says about one plugin: tokens (always-on, or null if not
 * shown), inventory (the component list was found), mcp (ships MCP servers, whose tool schemas the token figure leaves out), and
 * beyondSkills (has hooks, agents, MCP or LSP servers — parts the usage counters don't see).
 */
export function parseDetails(text) {
  const m = /Always-on:\s*~?([\d,]+)\s*tok/.exec(text);
  const count = (label) => Number(new RegExp(`^\\s*${label} \\((\\d+)\\)`, "m").exec(text)?.[1] ?? 0);
  const mcp = count("MCP servers") > 0;
  return {
    tokens: m ? Number(m[1].replace(/,/g, "")) : null,
    inventory: /Component inventory/.test(text), // false = we can't tell what the plugin contains
    mcp,
    beyondSkills: mcp || count("Hooks") > 0 || count("Agents") > 0 || count("LSP servers") > 0,
  };
}

/** The usage counters from a parsed ~/.claude.json, or null if they can't be trusted. */
export function readUsage(config) {
  if (!isObject(config) || !isObject(config.pluginUsage)) return null;
  return { plugins: config.pluginUsage, skills: isObject(config.skillUsage) ? config.skillUsage : {} };
}

// Uses of one plugin: its own counter, or its skills' counters if those add up higher.
// Returns null when no counter mentions it — unknown, which is not the same as unused.
// sharedName: another enabled plugin has the same name, so skill counters can't be told apart.
function usageFor(id, usage, sharedName) {
  if (!usage) return null;
  const counted = (e) => isObject(e) && Number.isInteger(e.usageCount) && e.usageCount >= 0;
  const own = counted(usage.plugins[id]) ? usage.plugins[id] : null;
  const [name, market] = id.split("@");
  // A single-skill plugin synced from claude.ai is recorded as `anthropic-skills:<name>`.
  const mine = (key) => key.startsWith(name + ":") || (market === "synced" && key === `anthropic-skills:${name}`);
  let skills = Object.entries(usage.skills)
    .filter(([key, e]) => mine(key) && counted(e))
    .map(([, e]) => e);
  if (sharedName) {
    // Someone used a skill of this name, but we can't say which twin: unknown for both.
    if (skills.some((e) => e.usageCount > 0)) return null;
    skills = [];
  }
  if (!own && !skills.length) return null;
  const uses = Math.max(own?.usageCount ?? 0, skills.reduce((n, e) => n + e.usageCount, 0));
  const validDate = (t) => Number.isFinite(t) && !Number.isNaN(new Date(t).getTime());
  const stamps = [own, ...skills].filter((e) => e?.usageCount > 0 && validDate(e.lastUsedAt)).map((e) => e.lastUsedAt);
  return { uses, lastUsed: stamps.length ? Math.max(...stamps) : null };
}

/**
 * plugins: entries from `claude plugin list --json`. details: { id: parseDetails() | null }
 * (null = the details call failed). usage: readUsage() result.
 * Returns one row per enabled plugin id, sorted by cost, highest first, unknown cost last.
 */
export function rank(plugins, details, usage) {
  const ids = [...new Set(plugins.filter((p) => p.enabled).map((p) => p.id))];
  const names = ids.map((id) => id.split("@")[0]);
  return ids
    .map((id, i) => {
      const d = details[id] ?? null;
      const u = usageFor(id, usage, names.indexOf(names[i]) !== names.lastIndexOf(names[i]));
      // Zero uses only means "unused" for a plugin that is nothing but skills.
      const trusted = u && (u.uses > 0 || (d?.inventory && !d.beyondSkills));
      return {
        id,
        tokens: d?.tokens ?? null,
        mcp: d?.mcp ?? false,
        uses: trusted ? u.uses : null,
        lastUsed: trusted ? u.lastUsed : null,
        candidate: Boolean(trusted) && u.uses === 0,
      };
    })
    .filter((r) => r.tokens === null || r.tokens >= FLOOR || r.mcp)
    .sort((a, b) => (b.tokens ?? -1) - (a.tokens ?? -1) || a.id.localeCompare(b.id));
}

export function render(rows, usageKnown) {
  const num = (n) => n.toLocaleString("en-US");
  const table = [
    ["Plugin", "Always-on", "Uses", "Last used", ""],
    ...rows.map((r) => [
      r.id,
      r.tokens === null ? "unknown" : `~${num(r.tokens)} tok`,
      r.uses === null ? "unknown" : String(r.uses),
      r.uses === null || (r.uses > 0 && !r.lastUsed) ? "unknown" : r.lastUsed ? new Date(r.lastUsed).toISOString().slice(0, 10) : "never",
      r.candidate ? "candidate to disable" : r.mcp ? "+ MCP tools, not counted" : "",
    ]),
  ];
  const widths = table[0].map((_, i) => Math.max(...table.map((row) => row[i].length)));
  const lines = table.map((row) => row.map((cell, i) => cell.padEnd(widths[i])).join("  ").trimEnd());
  const marked = rows.filter((r) => r.candidate);
  const total = marked.reduce((n, r) => n + (r.tokens ?? 0), 0);
  lines.push(
    "",
    !rows.length
      ? "No enabled plugins above the noise floor."
      : !usageKnown
        ? "Usage counts are unavailable, so no candidates are marked. Costs are still valid."
        : marked.length
          ? `${marked.length} candidate(s) to disable: ~${num(total)} tokens always-on.`
          : "No candidates: no listed plugin shows zero uses.",
    "Costs are projections: the skill listing is capped, so real cost can be lower, and MCP tools are not counted. Run /context for the live figure.",
    "Usage counting is partial (skill use, some hooks). \"unknown\" means not tracked, not unused.",
  );
  return lines.join("\n");
}

const run = promisify(execFile);
// On Windows an npm-installed `claude` is a .cmd shim, which needs a shell to start.
const SHELL = process.platform === "win32";
async function claude(args, what) {
  try {
    return (await run(CLAUDE, args, { maxBuffer: 16 * 1024 * 1024, timeout: 60_000, shell: SHELL })).stdout;
  } catch (e) {
    throw new Error(
      e.code === "ENOENT"
        ? `could not run "${CLAUDE}" — is Claude Code installed and on PATH?`
        : e.killed
          ? `"claude ${what}" timed out`
          : `"claude ${what}" failed${Number.isInteger(e.code) ? ` (exit ${e.code})` : ""}`,
    );
  }
}

async function main() {
  let plugins;
  try {
    plugins = JSON.parse(await claude(["plugin", "list", "--json"], "plugin list --json"));
  } catch (e) {
    if (e instanceof SyntaxError) throw new Error('"claude plugin list --json" did not return JSON');
    throw e;
  }
  if (!Array.isArray(plugins)) throw new Error('"claude plugin list --json" did not return a list');
  plugins = plugins.filter((p) => isObject(p) && typeof p.id === "string");

  // One `details` call per enabled plugin, a few at a time. A failed call means unknown cost.
  // Ids go on a command line (through a shell on Windows), so odd ones are skipped.
  const details = {};
  const ids = [...new Set(plugins.filter((p) => p.enabled).map((p) => p.id))];
  const queue = [...ids];
  const worker = async () => {
    for (let id; (id = queue.shift()); )
      details[id] = /^[\w.@~-]+$/.test(id)
        ? await claude(["plugin", "details", id], "plugin details").then(parseDetails, () => null)
        : null;
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (ids.length && ids.every((id) => details[id] === null))
    throw new Error('"claude plugin details" failed for every plugin, so no costs can be shown');

  let usage = null;
  try {
    const dir = process.env.CLAUDE_CONFIG_DIR || homedir();
    usage = readUsage(JSON.parse(readFileSync(join(dir, ".claude.json"), "utf8")));
  } catch {} // no file, or not JSON: usage stays unknown

  console.log(render(rank(plugins, details, usage), usage !== null));
}

// realpath: the skill may be installed through a symlink.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)))
  main().catch((e) => {
    console.error(`plugin-diet: ${String(e.message).split("\n")[0]}`);
    process.exit(1);
  });
