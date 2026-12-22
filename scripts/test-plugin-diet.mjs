#!/usr/bin/env node
// Acceptance tests for plugin diet (docs/completed/plugin-diet-20261222.md). Run: node scripts/test-plugin-diet.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const script = join(root, "skills/plugin-diet/diet.mjs");

// A fake `claude` CLI and a fake home, so the tests never touch the real install.
const tmp = mkdtempSync(join(tmpdir(), "plugin-diet-"));
const fake = join(tmp, "claude");
const PLUGINS = [
  { id: "small@m", enabled: true },
  { id: "big@synced", enabled: true },
  { id: "used@m", enabled: true },
  { id: "builtin@builtin", enabled: true },
  { id: "off@m", enabled: false },
  { id: "nocost@m", enabled: true },
];
const cost = (n, parts = "") => `x\nComponent inventory\n${parts}Projected token cost\n  Always-on:   ${n} tok   added to every session`;
const DETAILS = {
  "small@m": cost("~300"),
  "big@synced": cost("~35,501", "  Skills (131)  a, b\n  Hooks (0)\n  MCP servers (0)\n"),
  "used@m": cost("~1,067"),
  "builtin@builtin": cost("~0"),
  "off@m": cost("~9,999"),
  "nocost@m": "x\n(no cost shown)",
};
// The fake reads its answers from $FAKE_DATA: { plugins, details: { id: text } }. A missing id fails.
writeFileSync(
  fake,
  `#!/usr/bin/env node
const data = JSON.parse(require("node:fs").readFileSync(process.env.FAKE_DATA, "utf8"));
const [, , a, b, c] = process.argv;
if (a === "plugin" && b === "list") console.log(JSON.stringify(data.plugins));
else if (a === "plugin" && b === "details" && typeof data.details[c] === "string") console.log(data.details[c]);
else process.exit(2);
`,
);
chmodSync(fake, 0o755);

const run = (config, { claude = fake, plugins = PLUGINS, details = DETAILS, entry = script } = {}) => {
  const h = mkdtempSync(join(tmp, "home-"));
  if (config !== undefined) writeFileSync(join(h, ".claude.json"), typeof config === "string" ? config : JSON.stringify(config));
  const data = join(tmp, "data.json");
  writeFileSync(data, JSON.stringify({ plugins, details }));
  const before = readdirSync(h).sort().join();
  const r = spawnSync(process.execPath, [entry], {
    encoding: "utf8",
    env: { ...process.env, HOME: h, USERPROFILE: h, CLAUDE_CONFIG_DIR: "", PLUGIN_DIET_CLAUDE: claude, FAKE_DATA: data },
  });
  return { ...r, wroteNothing: readdirSync(h).sort().join() === before };
};
const line = (out, id) => out.split("\n").find((l) => l.includes(id));

try {
  const USAGE = {
    pluginUsage: {
      "small@m": { usageCount: 0, lastUsedAt: 1793507894540 },
      "big@synced": { usageCount: 0, lastUsedAt: 1793507894540 },
      "used@m": { usageCount: 3, lastUsedAt: 1793599572991 },
      "nocost@m": { usageCount: 0 },
    },
    skillUsage: {},
  };

  // 1. Lists every enabled plugin above the noise floor, sorted by cost, highest first.
  let r = run(USAGE);
  assert.equal(r.status, 0, `exits cleanly: ${r.stderr}`);
  const out = r.stdout;
  for (const id of ["big@synced", "used@m", "small@m", "nocost@m"]) assert.ok(line(out, id), `lists ${id}`);
  assert.ok(!line(out, "builtin@builtin"), "leaves out plugins under the noise floor");
  assert.ok(!line(out, "off@m"), "leaves out disabled plugins");
  assert.ok(out.indexOf("big@synced") < out.indexOf("used@m"), "highest cost first");
  assert.ok(out.indexOf("used@m") < out.indexOf("small@m"), "sorted by cost");
  assert.ok(out.indexOf("small@m") < out.indexOf("nocost@m"), "unknown cost sorts last");
  assert.match(line(out, "big@synced"), /35,501/, "shows always-on tokens");
  assert.match(line(out, "nocost@m"), /unknown/, "a cost that can't be read shows as unknown");
  assert.match(line(out, "used@m"), /\b3\b/, "shows the use count");
  assert.match(line(out, "used@m"), /2026-11-0[23]/, "shows when it was last used");
  assert.match(line(out, "big@synced"), /never/, "an unused plugin shows no last-used date");

  // 2. Zero uses marks a candidate; one or more uses does not.
  assert.match(line(out, "big@synced"), /candidate/i, "unused plugin is a candidate");
  assert.match(line(out, "small@m"), /candidate/i, "unused small plugin is a candidate");
  assert.doesNotMatch(line(out, "used@m"), /candidate/i, "used plugin is not a candidate");
  assert.doesNotMatch(line(out, "nocost@m"), /candidate/i, "no component list read: zero uses is not trusted");

  // Skill-level use counts as plugin use.
  r = run({ pluginUsage: USAGE.pluginUsage, skillUsage: { "big:some-skill": { usageCount: 2, lastUsedAt: 1793599572991 } } });
  assert.doesNotMatch(line(r.stdout, "big@synced"), /candidate/i, "a used skill makes its plugin used");

  // 3. Usage counters missing or malformed: costs still print, usage unknown, no candidates, clean exit.
  for (const [label, config] of [
    ["no config file", undefined],
    ["no counters", {}],
    ["wrong type", { pluginUsage: "nope", skillUsage: 7 }],
    ["not JSON", "{ broken"],
  ]) {
    r = run(config);
    assert.equal(r.status, 0, `${label}: exits cleanly: ${r.stderr}`);
    assert.match(line(r.stdout, "big@synced"), /35,501/, `${label}: still shows cost`);
    assert.match(line(r.stdout, "big@synced"), /unknown/, `${label}: usage is unknown`);
    assert.doesNotMatch(r.stdout.replace(/^.*no candidates.*$/gim, ""), /candidate/i, `${label}: marks no candidates`);
  }
  // A plugin the counters don't mention is unknown, not unused.
  r = run({ pluginUsage: { "used@m": { usageCount: 3 } }, skillUsage: {} });
  assert.doesNotMatch(line(r.stdout, "big@synced"), /candidate/i, "an untracked plugin is not a candidate");
  assert.match(line(r.stdout, "big@synced"), /unknown/, "an untracked plugin shows unknown usage");

  // 4. `claude` missing or failing: one line on stderr, non-zero exit, no stack trace.
  for (const [label, bin] of [["missing", join(tmp, "no-such-claude")], ["failing", process.execPath]]) {
    r = run(USAGE, { claude: bin });
    assert.notEqual(r.status, 0, `${label} CLI: exits non-zero`);
    assert.equal(r.stderr.trim().split("\n").length, 1, `${label} CLI: one line, got: ${r.stderr}`);
    assert.doesNotMatch(r.stderr, /\n\s+at /, `${label} CLI: no stack trace`);
  }

  // Every details call failing is an error too, not a table of unknowns.
  r = run(USAGE, { details: {} });
  assert.notEqual(r.status, 0, "all details failing: exits non-zero");
  assert.equal(r.stderr.trim().split("\n").length, 1, `all details failing: one line, got: ${r.stderr}`);
  // One failing details call only costs that row its figure.
  r = run(USAGE, { details: { ...DETAILS, "small@m": undefined } });
  assert.equal(r.status, 0, "one details call failing: still reports");
  assert.match(line(r.stdout, "small@m"), /unknown/, "one details call failing: that cost is unknown");
  assert.doesNotMatch(line(r.stdout, "small@m"), /candidate/i, "a plugin we know nothing about is not a candidate");

  // Zero uses only counts for skills-only plugins: hooks, agents, MCP and LSP aren't tracked.
  for (const part of ["Hooks (2)", "Agents (1)", "MCP servers (1)", "LSP servers (1)"]) {
    r = run(USAGE, { details: { ...DETAILS, "small@m": cost("~300", `  Skills (1)  a\n  ${part}\n`) } });
    assert.doesNotMatch(line(r.stdout, "small@m"), /candidate/i, `${part}: zero uses is not a candidate`);
    assert.match(line(r.stdout, "small@m"), /unknown/, `${part}: usage shows as unknown`);
  }
  // A plugin with MCP servers stays in the table even under the noise floor, flagged as undercounted.
  r = run(USAGE, { details: { ...DETAILS, "builtin@builtin": cost("~0", "  MCP servers (1)\n") } });
  assert.match(line(r.stdout, "builtin@builtin") ?? "", /MCP tools, not counted/, "MCP plugin is listed and flagged");

  // The same id listed twice (two scopes) is one row, counted once.
  r = run(USAGE, { plugins: [...PLUGINS, { id: "small@m", enabled: true, scope: "project" }] });
  assert.equal(r.stdout.split("small@m").length - 1, 1, "duplicate id prints once");
  assert.match(r.stdout, /2 candidate\(s\) to disable: ~35,801 tokens/, "duplicate id is counted once");

  // Two enabled plugins with the same name can't share skill counters.
  const twins = { plugins: [...PLUGINS, { id: "big@other", enabled: true }], details: { ...DETAILS, "big@other": cost("~500") } };
  r = run({ pluginUsage: { ...USAGE.pluginUsage, "big@other": { usageCount: 0 } }, skillUsage: { "big:s": { usageCount: 2 } } }, twins);
  for (const id of ["big@other", "big@synced"]) {
    assert.doesNotMatch(line(r.stdout, id), /candidate/i, `${id}: a skill of that name was used, so neither twin is a candidate`);
    assert.match(line(r.stdout, id), /unknown/, `${id}: usage is unknown`);
  }
  r = run({ pluginUsage: { ...USAGE.pluginUsage, "big@other": { usageCount: 0 } }, skillUsage: {} }, twins);
  assert.match(line(r.stdout, "big@other"), /candidate/i, "twins with no skill use at all are still candidates");
  // A single-skill synced plugin is recorded under anthropic-skills:<name>.
  r = run({ pluginUsage: USAGE.pluginUsage, skillUsage: { "anthropic-skills:big": { usageCount: 4, lastUsedAt: 1793599572991 } } });
  assert.match(line(r.stdout, "big@synced"), /\b4\b/, "anthropic-skills:<name> counts for <name>@synced");

  // A bad timestamp never crashes the report or shows "never" beside real uses.
  for (const lastUsedAt of [1e20, "2026-11-02", undefined]) {
    r = run({ pluginUsage: { ...USAGE.pluginUsage, "used@m": { usageCount: 3, lastUsedAt } }, skillUsage: {} });
    assert.equal(r.status, 0, `lastUsedAt ${lastUsedAt}: exits cleanly: ${r.stderr}`);
    assert.doesNotMatch(line(r.stdout, "used@m"), /never/, `lastUsedAt ${lastUsedAt}: not shown as never`);
  }

  // Reached through a symlink (a linked skills dir), it still runs.
  const link = join(tmp, "linked");
  symlinkSync(join(root, "skills/plugin-diet"), link, "dir");
  r = run(USAGE, { entry: join(link, "diet.mjs") });
  assert.match(r.stdout, /big@synced/, "runs through a symlink");

  // 5. The script writes no files.
  assert.ok(run(USAGE).wroteNothing, "home directory is untouched");
  assert.doesNotMatch(readFileSync(script, "utf8"), /writeFile|appendFile|mkdir|rmSync|unlink|rename/, "no write calls in the script");

  // 6. Manifest entry present, and the manifest check is green.
  const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
  const mod = manifest.modules.find((m) => m.id === "plugin-diet");
  assert.ok(mod, "manifest has plugin-diet");
  assert.equal(mod.type, "skill");
  assert.equal(mod.source, "skills/plugin-diet");
  assert.ok(!mod.optional, "plugin-diet is a core module");
  const check = spawnSync(process.execPath, [join(root, "scripts/check.mjs")], { encoding: "utf8" });
  assert.equal(check.status, 0, `check.mjs green: ${check.stderr}`);

  // 8 (the automatable part). The skill is hidden from the model's listing.
  const skill = readFileSync(join(root, "skills/plugin-diet/SKILL.md"), "utf8");
  assert.match(skill.split("---")[1] ?? "", /^disable-model-invocation:\s*true\s*$/m, "skill sets disable-model-invocation");
  assert.match(skill.split("---")[1] ?? "", /^name:\s*plugin-diet\s*$/m, "skill is named plugin-diet");

  console.log("plugin-diet tests OK");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
