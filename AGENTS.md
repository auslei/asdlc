# asdlc — installer brief (auto-loaded)

This repo is a distribution of installable agent-config modules. This file is the
asdlc repo's own `AGENTS.md`, so your coding tool auto-loaded it. It is **not** a
module that gets copied anywhere — the payload modules live in `rules/`, `agents/`,
`commands/`, and `skills/`, and the installer copies them **out** to a target scope
(`~/.claude` or another project). Installing never edits this repo.

**When the user asks you to install** one or more modules, follow the steps below.
If they ask **what's available**, list the modules from `manifest.json` grouped by
type (id — title — description) and stop; don't install. Otherwise, treat this as an
ordinary repo you're working on. There is no monolithic install script — you make the
decisions below; a small helper, `scripts/merge.mjs`, does the one deterministic step
(the marked-block merge). This file + `manifest.json` are the rest of the installer.

## 1. Figure out what and where

From the user's prompt, determine:

- **Modules** — one or more `id`s from `manifest.json`, or a group:
  - `all` → every module.
  - `all rules` → every module with `"type": "rule"`.
  - a single id (e.g. `dev-workflow`), or a list.
  - If the user is vague ("install your workflow"), map to the closest ids and
    confirm the list before writing anything.
- **Scope** — where it lands:
  - `project` → **a target project the user names by path** (e.g. `~/dev/my-app`).
    You are currently *inside the asdlc repo* — that's why this brief auto-loaded — so
    "this project" / the current directory is asdlc, **never** the target. Always
    install to an explicit path. If the user didn't give one, ask for it. **Refuse to
    install into the asdlc repo itself** — recognize it by a root `manifest.json` plus
    this installer `AGENTS.md`; if the resolved path is this repo, stop and ask for the
    real target.
  - `global` → the target agent's home config dir (Claude Code `~/.claude`, Codex
    `~/.codex`, Gemini `~/.gemini`; see 3b).
  - If unstated, use each module's `defaultScope` from the manifest and say so.
- **Target coding agent** — which tool will *use* this config (Claude Code, Codex,
  Cursor, Windsurf, Gemini CLI, Copilot). This is the tool the config is *for*, which
  may differ from the tool running the install. **If the user hasn't said, ask** — it
  decides the instruction filename and whether `agent`/`command`/`skill` modules apply
  (see the table in 3a). The one exception: if the target already has an instruction
  file (step 3a.2), that answers it — skip the question.

If you can't resolve the modules, scope, or target agent from the prompt, ask once,
then proceed.

## 2. Resolve dependencies and recommendations

For each selected module, read its `requires` array and add those ids too
(transitively). A module is only installed once even if several things need it.

Then read `recommends` — modules a rule works best with but that aren't portable
(e.g. `dev-workflow` recommends the `test-runner` and `section-implementer` agents).
**Include a recommended module only if the target agent supports its type** — agents,
commands, and skills need Claude Code. So on a Claude Code target, auto-add them; on
any other tool, skip them and tell the user the rule falls back to its inline path.

Tell the user which dependencies and recommendations you pulled in.

## 3. Resolve target paths

### 3a. Decide which instruction file rules go into (project scope)

Don't assume `CLAUDE.md` or `AGENTS.md` — **detect the target project's convention
and pick the file it actually uses.** Decide in this order; stop at the first that
applies:

1. **Honor an explicit request.** If the user named a file ("put it in `CLAUDE.md`"),
   use that.
2. **An existing, git-tracked instruction file wins.** Check the target root for these,
   in order, and append to the first that exists **and is tracked** (not gitignored) —
   don't create a second competing file:
   `CLAUDE.md` (Claude Code) · `AGENTS.md` (Codex/Cursor/cross-tool) · `GEMINI.md` ·
   `.github/copilot-instructions.md` · `.cursorrules`.
3. **Skip framework-owned files.** If `AGENTS.md` exists but is **gitignored or
   auto-generated** — e.g. Next.js writes a `nextjs-agent-rules` block and gitignores
   `AGENTS.md` (check `.gitignore` and for that marker) — do **not** write rules there;
   the framework will churn it. Fall back to `CLAUDE.md` and say why.
4. **Greenfield (no instruction file).** Use the **target coding agent** from step 1 —
   ask if you don't have it — and map it to its file:

   | Target agent | Instruction file | `agent`/`command`/`skill` modules |
   |--------------|------------------|-----------------------------------|
   | Claude Code | `CLAUDE.md` | supported (`.claude/…`) |
   | Codex (OpenAI) | `AGENTS.md` | not supported — skip, say so |
   | Cursor | `AGENTS.md` | not supported — skip, say so |
   | Windsurf | `AGENTS.md` | not supported — skip, say so |
   | Gemini CLI | `GEMINI.md` | not supported — skip, say so |
   | GitHub Copilot | `.github/copilot-instructions.md` | not supported — skip, say so |
   | unknown / "portable" | `AGENTS.md` (cross-tool standard) | skip, say so |

Write rules to the **one** file you chose. Only write a second (e.g. mirror into
`AGENTS.md`) if the user explicitly asks. State which file you picked and why.

### 3b. Target paths (by type + scope)

`<target>` = the project path the user gave in step 1 (not the current directory).

| type | project scope | global scope |
|------|---------------|--------------|
| `rule` | `<target>/` + the file chosen in **3a** | the agent's global file (see note) |
| `agent` | `<target>/.claude/agents/<file>` | `~/.claude/agents/<file>` |
| `command` | `<target>/.claude/commands/<file>` | `~/.claude/commands/<file>` |
| `skill` | `<target>/.claude/skills/<dir>/` | `~/.claude/skills/<dir>/` |

`<file>` / `<dir>` = the basename of the module's `source`.
Create parent directories as needed. (`agent`/`command`/`skill` are Claude-Code-only,
so their global home is always `~/.claude/…` regardless of the target agent.)

**Global rules honor the target agent too** — don't assume `~/.claude`:

| Target agent | Global rules file |
|--------------|-------------------|
| Claude Code | `~/.claude/CLAUDE.md` |
| Codex (OpenAI) | `~/.codex/AGENTS.md` |
| Gemini CLI | `~/.gemini/GEMINI.md` |
| Cursor / Windsurf / Copilot | no standard global instructions file — tell the user, and install `project` scope instead (or write a path they name) |

If you don't know the target agent for a global install, ask.

## 4. Install each module

**Rules (type `rule`)** — merge the module into the instruction file chosen in **3a**
by running the merge helper (don't hand-edit the file — this step is deterministic):

```
node scripts/merge.mjs <chosen-file> <id> < <module-source>
# e.g. node scripts/merge.mjs ~/dev/my-app/CLAUDE.md dev-workflow < rules/dev-workflow.md
```

It wraps the content in `<!-- asdlc:<id> START -->`…`END` markers, **replaces** an
existing block of the same id in place, **appends** one if absent (preserving any
unmanaged content in the file), and **creates** the file if missing — so re-installing
updates rather than duplicates. Run it once per rule, with the target file from 3a.

**Agents / commands / skills (types `agent`, `command`, `skill`)** — copy the
source file (or directory, for skills) to the resolved target path, overwriting any
existing copy. These are Claude-Code-native; they have no AGENTS.md form. If the
user's tool isn't Claude Code, say the module was copied but that tool won't read it.

## 5. Report, then send them to the target project

List what you installed: each module id, its type, and the exact path(s) it landed
in. Name any dependencies you added. Name anything skipped and why (e.g. a command
copied but the current tool can't run it).

Then **remind the user to switch projects.** They ran this from inside the asdlc repo,
which is only the installer — the config now lives in `<target>` (or `~/.claude` for a
global install). Tell them to exit this session and open `<target>` in their coding
agent for the config to take effect. For a global install, a new session anywhere
picks it up.

## Uninstall

Same resolution, reversed:
- **rule** → re-run 3a to find the file it was installed into, then
  `node scripts/merge.mjs <that-file> <id> --remove` (strips the block, leaves the
  rest of the file intact).
- **agent / command / skill** → delete the copied file or directory.

## Adding your own module

1. Drop the file(s) into `rules/`, `agents/`, `commands/`, or `skills/`.
2. Add one entry to `manifest.json` (`id`, `type`, `title`, `description`,
   `source`, `requires`, `defaultScope`, `portable`).
3. Run `node scripts/check.mjs` to confirm the manifest is consistent.

That's it — the installer picks it up automatically.
