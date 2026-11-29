# asdlc — installer brief (auto-loaded)

This repo is a distribution of installable agent-config modules. This file is the
asdlc repo's own `AGENTS.md`, so your coding tool auto-loaded it. It is **not** a
module that gets copied anywhere — the payload modules live in `rules/`, `agents/`,
`commands/`, and `skills/`, and the installer copies them **out** to a target scope
(`~/.claude` or another project). Installing never edits this repo.

**When the user asks you to install** one or more modules, follow the steps below.
Otherwise, treat this as an ordinary repo you're working on. There is no install
script — this file + `manifest.json` are the whole installer.

## 1. Figure out what and where

From the user's prompt, determine:

- **Modules** — one or more `id`s from `manifest.json`, or a group:
  - `all` → every module.
  - `all rules` → every module with `"type": "rule"`.
  - a single id (e.g. `dev-workflow`), or a list.
  - If the user is vague ("install your workflow"), map to the closest ids and
    confirm the list before writing anything.
- **Scope** — where it lands:
  - `project` → the current working directory (the repo the user is in).
  - `global` → the user's home Claude dir (`~/.claude`).
  - If unstated, use each module's `defaultScope` from the manifest and say so.

If you can't resolve the modules or scope from the prompt, ask once, then proceed.

## 2. Resolve dependencies

For each selected module, read its `requires` array and add those ids too
(transitively). A module is only installed once even if several things need it.
Tell the user which dependencies you're pulling in.

## 3. Resolve target paths (by type + scope)

| type | project scope | global scope |
|------|---------------|--------------|
| `rule` | `./CLAUDE.md` **and** `./AGENTS.md` | `~/.claude/CLAUDE.md` (see note on AGENTS.md) |
| `agent` | `./.claude/agents/<file>` | `~/.claude/agents/<file>` |
| `command` | `./.claude/commands/<file>` | `~/.claude/commands/<file>` |
| `skill` | `./.claude/skills/<dir>/` | `~/.claude/skills/<dir>/` |

`<file>` / `<dir>` = the basename of the module's `source`.
Create parent directories as needed.

**Global AGENTS.md:** there is no single standard location (Codex uses
`~/.codex/AGENTS.md`, others differ). For `global` scope, write rules to
`~/.claude/CLAUDE.md` only, and tell the user that if they want a global AGENTS.md
for another tool, name the path and you'll mirror the same blocks there.

## 4. Install each module

**Rules (type `rule`)** — merge into each target markdown file (`CLAUDE.md`, and
`AGENTS.md` when `portable` is true and the scope has one). Wrap the content in
idempotency markers so re-installing updates in place instead of duplicating:

```
<!-- claude-config:<id> START -->
<contents of source file>
<!-- claude-config:<id> END -->
```

- If a block with the same `<id>` markers already exists in the target, **replace**
  everything between START and END (inclusive) with the fresh block.
- Otherwise **append** the block to the end of the file, with one blank line before it.
- If the target file doesn't exist, create it with the block as its contents.

**Agents / commands / skills (types `agent`, `command`, `skill`)** — copy the
source file (or directory, for skills) to the resolved target path, overwriting any
existing copy. These are Claude-Code-native; they have no AGENTS.md form. If the
user's tool isn't Claude Code, say the module was copied but that tool won't read it.

## 5. Report

List what you installed: each module id, its type, and the exact path(s) it landed
in. Name any dependencies you added. Name anything skipped and why (e.g. a command
copied but the current tool can't run it).

## Uninstall

Same resolution, reversed:
- **rule** → delete the `<!-- claude-config:<id> START -->`…`END` block from each
  target file.
- **agent / command / skill** → delete the copied file or directory.

## Adding your own module

1. Drop the file(s) into `rules/`, `agents/`, `commands/`, or `skills/`.
2. Add one entry to `manifest.json` (`id`, `type`, `title`, `description`,
   `source`, `requires`, `defaultScope`, `portable`).
3. Run `node scripts/check.mjs` to confirm the manifest is consistent.

That's it — the installer picks it up automatically.
