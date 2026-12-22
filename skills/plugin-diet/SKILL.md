---
name: plugin-diet
description: Find plugins that cost context in every session but are never used, and turn them off on request.
disable-model-invocation: true
---

# Plugin diet

Every enabled plugin adds text to every session. This skill shows which ones cost the
most and have never been used, and turns off the ones the Human picks.

## 1. Run the report

Run the helper that sits next to this file — `diet.mjs`, in this skill's base directory:

```
node <this skill's directory>/diet.mjs
```

It is read-only. It prints one row per enabled plugin: always-on tokens, use count, last
used, and `candidate to disable` for plugins with zero recorded uses. If it exits with an
error, relay its one-line message and stop.

## 2. Present it

Show the table as it is. Then, in a few short lines:

- Name the candidates worth acting on, biggest cost first. Skip tiny ones unless asked.
- Say that costs are projections, and that `/context` shows the live figure. Rows marked
  `+ MCP tools, not counted` cost more than shown.
- Say that "unused" means no use recorded on this machine. A plugin can be unused here
  and still wanted — the Human decides.
- Usage counting is partial (skill use, some hooks). `unknown` means not tracked — never
  treat it as unused, and don't guess from the cost.
- Skills often call each other. If one plugin's skill relies on another's, say so before
  recommending either.

Recommend; don't decide. Change nothing yet.

## 3. Turn off only what the Human names

Ask which plugins to disable, and where:

| Where | Command |
|-------|---------|
| This project only, for me | `claude plugin disable <id> --scope local` |
| Everywhere | `claude plugin disable <id> --scope user` |

Rules:

- **Disable, never uninstall.** `claude plugin enable <id>` (same scope) undoes it.
- One command per plugin the Human named. Never `--all`.
- Plugins ending in `@synced` come from the Human's claude.ai account. Disabling one here
  only affects Claude Code, not claude.ai.
- If a command errors, relay the error and stop; don't try another scope on your own.
- Then check: run `claude plugin list --json` and name any plugin that is still enabled.
  That happens when a project's own settings turn it on — those win over "everywhere".
- Tell the Human to run `/reload-plugins` or start a new session, then `/context` to see
  the change.

## 4. Connectors (pointer only)

This skill does not measure connectors. Their tools load by name only, so they cost
little. If the Human asks: `/mcp` toggles a connector for the current project, and
`"disableClaudeAiConnectors": true` in a settings file turns off all claude.ai connectors
for that scope.

<!-- asdlc by Anthony Sun (anthonysun.ai) · MIT · https://github.com/auslei/asdlc -->
