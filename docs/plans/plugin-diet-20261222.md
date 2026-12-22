From: session discussion 2026-12-22 (context cost before coding starts). Independent of `docs/plans/workflow-sizing-20261222.md`; ships first.

Status: approved 2026-12-22 — in progress on `feature/plugin-diet`.

# Plugin diet

## Motivation
Plugins and skills load into every session. Many are never used in coding work, and they cost far more context than the asdlc rules do. Nothing in asdlc helps a user find and switch them off.

Measured on the author's machine (2026-12-22, `claude plugin details`):

| Plugin | Always-on cost (projected) | Times used |
|---|---|---|
| `social-media-skills@synced` | ~35,500 tokens | 0 |
| `stripe@synced` | ~2,400 | 0 |
| `runpod@synced` | ~1,400 | 0 |
| `ui-ux-pro-max` | ~1,100 | 0 |
| `engineering@synced` | ~900 | 0 |
| All asdlc rules, for comparison | ~6,000 | every session |

The projected cost is an upper bound. Claude Code caps the skill listing at about 1% of the context window and drops descriptions of the least-used skills first. So an unused plugin with many skills also pushes other skills' descriptions out of the listing.

## Goal
A user runs one command and sees which plugins cost context but are never used, with the exact way to turn each one off. Nothing changes without their yes.

## Decisions
- **One skill, one helper script.** `skills/plugin-diet/SKILL.md` plus `skills/plugin-diet/diet.mjs`. The script does the deterministic part (gather, rank, print). The skill tells Claude how to present it and how to apply a change.
- **Built on documented commands.** `claude plugin list --json` for what is enabled, `claude plugin details <id>` for the always-on token cost, `claude plugin disable <id> --scope <scope>` to switch off.
- **Usage counts are best effort.** They come from `pluginUsage` / `skillUsage` in `~/.claude.json`, which are undocumented. If they are missing or shaped differently, the report still shows cost and marks usage as "unknown".
- **Report first.** The script is read-only. Claude disables a plugin only after the Human names it and picks a scope (this project only, or everywhere).
- **Disable, never uninstall.** Reversible with `claude plugin enable`.
- **Zero always-on cost.** The skill sets `disable-model-invocation: true`, so it adds nothing to context and runs only when the user types `/plugin-diet`.
- **Core module**, not optional — it is a utility, not a personal preference.

## Assumptions
- `claude plugin disable <name>@synced` works for account-synced plugins. The docs say `"<name>@synced": false` in `enabledPlugins` does; if the CLI refuses, the skill writes that key instead. To be confirmed in section 2.
- "Unused" means zero recorded uses. Plugins under ~50 tokens always-on (the built-ins) are left out of the report as noise.

## Rejected
- **Measuring real context with `/context`.** No documented machine-readable output. The skill points the user to `/context` for the true picture instead.
- **Auto-disabling anything unused.** A plugin can be unused here and wanted elsewhere.
- **Covering connectors in v1.** Connector tools are deferred — only their names load — so they cost little. The report ends with a one-line pointer (`/mcp` to toggle per project, or `disableClaudeAiConnectors` in settings).

## Acceptance criteria
1. Running the script lists every enabled plugin above the noise floor with: id, always-on tokens, use count, last used — sorted by cost, highest first.
2. A plugin with zero uses is marked as a candidate to disable; a plugin with one or more uses is not.
3. With the usage counters missing or malformed, the script still prints costs, shows usage as "unknown", marks no candidates, and exits cleanly.
4. If the `claude` CLI is missing or a command fails, the script says so in one line and exits non-zero — no stack trace.
5. The script writes no files.
6. `node scripts/check.mjs` is green with the new module in `manifest.json`.
7. *(hand-checked)* `/plugin-diet` in a real session shows the report, and disabling one named plugin takes effect after `/reload-plugins`.
8. *(hand-checked)* The skill does not appear in the model's skill listing.

## Sections
1. [ ] `skills/plugin-diet/diet.mjs` — pure `rank(plugins, costs, usage)` function plus a thin CLI wrapper that calls `claude`. Tests in `scripts/test-plugin-diet.mjs` feed fixtures to `rank`, so they need no `claude` binary.
2. [ ] `skills/plugin-diet/SKILL.md` — run the script, present the table, recommend, apply on confirmation, remind about `/reload-plugins` and `/context`.
3. [ ] `manifest.json` entry, `skills/README.md` note that a skill dir may hold a helper script, `README.md` "What's in it" row.

## Deviations
None yet.
