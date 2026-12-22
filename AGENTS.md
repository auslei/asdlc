# asdlc — installer brief (auto-loaded)

This repo is a distribution of installable **Claude Code** config modules. This file is
the asdlc repo's own `AGENTS.md`, so Claude Code auto-loaded it. It is **not** a module
that gets copied anywhere — the payload modules live in `rules/`, `agents/`, `commands/`,
and `skills/`, and the installer copies them **out** to a target (a project, or your
global `~/.claude`). Installing never edits this repo.

asdlc targets Claude Code: rules are markdown that becomes `CLAUDE.md`, and
agents/commands/skills are Claude Code's own formats.

**When the user asks you to install** one or more modules, follow the steps below. If they
ask **what's available**, list the modules from `manifest.json` grouped by type (id —
title — description) and stop; don't install. Otherwise, treat this as an ordinary repo
you're working on. There is no monolithic install script — you make the decisions below; a
small helper, `scripts/merge.mjs`, does the one deterministic step (the marked-block
merge). This file + `manifest.json` are the rest of the installer.

## 1. Figure out what and where

- **Modules** — the default is the **core set**: every module in `manifest.json` *without*
  `"optional": true`. Use it whenever the user says "install asdlc", "install the
  workflow", "install everything", or doesn't name modules.
  - Then offer each optional module in one line (id + description) and add it only if they
    say yes. `all` (or naming it) → core set + all optional modules, no question.
  - Naming specific ids still works (advanced, e.g. re-installing one rule). Warn that the
    rules reference each other, so a partial install can leave gaps.
- **Scope**:
  - `project` → a target project the user names by **path** (e.g. `~/dev/my-app`). You are
    inside the asdlc repo — that's why this brief auto-loaded — so "this project" / the
    current directory is asdlc, **never** the target. Always install to an explicit path;
    ask if the user didn't give one. **Refuse to install into asdlc itself** (recognize it
    by a root `manifest.json` + this `AGENTS.md`); if the resolved path is this repo, stop
    and ask for the real target.
  - `global` → `~/.claude`.
  - If unstated, use each module's `defaultScope` from the manifest and say so.

## 2. Resolve dependencies and recommendations

For each selected module, add its `requires` ids too (transitively); install each module
only once even if several need it. Then add its `recommends` ids — modules it works best
with (e.g. `dev-workflow` recommends the `test-runner` and `section-implementer` agents).
Tell the user what you pulled in.

## 3. Target paths

`<target>` = the project path from step 1 (not the current directory). `<file>` / `<dir>`
= the basename of the module's `source`. Create parent directories as needed.

| type | project scope | global scope |
|------|---------------|--------------|
| `rule` | `<target>/CLAUDE.md` (merged block) | `~/.claude/CLAUDE.md` (merged block) |
| `agent` | `<target>/.claude/agents/<file>` | `~/.claude/agents/<file>` |
| `command` | `<target>/.claude/commands/<file>` | `~/.claude/commands/<file>` |
| `skill` | `<target>/.claude/skills/<dir>/` | `~/.claude/skills/<dir>/` |

## 4. Install each module

**Before merging rules, check for clashes.** Read the target `CLAUDE.md`, and also
`~/.claude/CLAUDE.md` for a project install. Look at content *outside* `asdlc` markers:
- **No clash** — the file is empty or holds only unrelated content. Merge without asking;
  `merge.mjs` appends the marked block and leaves everything else untouched.
- **Any clash** — unmarked content that duplicates a rule (e.g. hand-pasted), contradicts
  it, or partially overlaps it (paraphrased, thinner, or extending it). Don't try to merge
  or reconcile the prose — you can't be sure that's clean. Offer the Human **back up and
  replace**, or skip the module:
  - **Back up and replace** — copy the file to `<file>.bak-<timestamp>` (never clobber an
    existing backup), then write the freshly-merged asdlc file. Tell the Human the backup
    name and that the replacement contains only the asdlc blocks — any personal content is
    preserved in the backup for them to re-add.
  - **Skip** — leave the file as-is and don't install the module.

  Never silently overwrite, and never leave two sections saying overlapping things.

**Rules (type `rule`)** — merge the module into the target `CLAUDE.md` by running the
merge helper (don't hand-edit the file — this step is deterministic):

```
node scripts/merge.mjs <target-CLAUDE.md> <id> < <module-source>
# e.g. node scripts/merge.mjs ~/dev/my-app/CLAUDE.md dev-workflow < rules/dev-workflow.md
```

It wraps the content in `<!-- asdlc:<id> START -->`…`END` markers, **replaces** an existing
block of the same id in place, **appends** one if absent (preserving any unmanaged content
in the file), and **creates** the file if missing — so re-installing updates rather than
duplicates. Run it once per rule.

**Agents / commands / skills** — copy the source file (or directory, for skills) to the
resolved target path, overwriting any existing copy.

**Retired rules** — some rules became skills, so an older install still holds their blocks.
On **every** install, whichever modules were chosen (even if no rule was merged or one was
skipped), run this once for each id in the manifest's top-level `retired` list against the
scope's `CLAUDE.md`, if that file exists:

```
node scripts/merge.mjs <target-CLAUDE.md> <retired-id> --remove
```

It prints `removed …` when it stripped a block and `no … block` when there was none (the
file is then left untouched). Tell the user only about the ones it removed. The matching
skill is in the core set; if the user chose specific ids and left it out, say which skill
now carries that guidance.

**Retired skills** — a skill that was replaced leaves its old directory in an older
install. On **every** install, for each id in the manifest's top-level `retiredSkills`
list, delete `skills/<id>/` from the scope's `.claude` directory if it exists (project:
`<target>/.claude/skills/<id>/`; global: `~/.claude/skills/<id>/`). Tell the user which
ones you deleted and which skill replaced them (`asdlc-project` → `asdlc-epic`). For a
**project** install, also check `~/.claude/skills/<id>/`: if it is there, don't delete it
unasked — say it still loads in every session and contradicts its replacement, and
recommend a **global re-install** (the old global rule still names the retired skill, so
deleting the directory alone leaves that rule pointing at nothing).

For a **project** install, also look in `~/.claude/CLAUDE.md` (you already read it for
clashes). If it holds retired blocks, don't strip them unasked — that file is outside the
scope the user chose. Tell the user which blocks are there, that they still load in every
session and duplicate the new skills, and offer to remove them.

## 5. Report, then send them to the target project

List what you installed: each module id, its type, and the exact path(s) it landed in.
Name any dependencies or recommendations you added.

Then **remind the user to switch projects.** They ran this from inside the asdlc repo,
which is only the installer — the config now lives in `<target>` (or `~/.claude` for a
global install). Tell them to exit this session and open `<target>` in Claude Code for the
config to take effect. For a global install, a new session anywhere picks it up.

End with one line, once: if asdlc helps, the README's **If you use it** section shows how
to credit it (badge, citation). Don't repeat it or push.

## Uninstall

Same resolution, reversed:
- **rule** → `node scripts/merge.mjs <target-CLAUDE.md> <id> --remove` (strips the block,
  leaves the rest of the file intact). Do the same for each `retired` id.
- each `retiredSkills` id → delete its directory too, if an old install left one.
- **agent / command / skill** → delete the copied file or directory.

## Adding your own module

1. Drop the file(s) into `rules/`, `agents/`, `commands/`, or `skills/`.
2. Add one entry to `manifest.json` (`id`, `type`, `title`, `description`, `source`,
   `requires`, `defaultScope`). It joins the core set automatically; add
   `"optional": true` only if it's a personal preference, not part of the workflow.
3. Run `node scripts/check.mjs` to confirm the manifest is consistent.

That's it — the installer picks it up automatically.
