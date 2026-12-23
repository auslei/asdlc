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
you're working on.

You make the decisions — what, where, and whether existing content clashes. The tool
`scripts/install.mjs` does everything mechanical, the same way every time. Don't copy
files or edit a `CLAUDE.md` by hand.

## 1. Figure out what and where

- **Modules** — the default is the **core set**: every module in `manifest.json` *without*
  `"optional": true`. Use it whenever the user says "install asdlc", "install the
  workflow", "install everything", or doesn't name modules.
  - Then offer each optional module in one line (id + description) and add it only if they
    say yes: name its id after the scope. "All" → `--all`, no question.
  - Naming specific ids still works (advanced, e.g. re-installing one rule). Warn that the
    rules reference each other, so a partial install can leave gaps.
- **Scope**:
  - `--project <path>` → a target project the user names by **path** (e.g. `~/dev/my-app`).
    You are inside the asdlc repo — that's why this brief auto-loaded — so "this project" /
    the current directory is asdlc, **never** the target. Ask if the user didn't give a
    path. The tool refuses the asdlc repo itself; if that happens, ask for the real target.
  - `--global` → `~/.claude`.
  - If unstated, use each module's `defaultScope` from the manifest and say so.

## 2. Dry run, and read what is already there

```
node scripts/install.mjs --global --dry-run
node scripts/install.mjs --project ~/dev/my-app --dry-run
```

It writes nothing. It prints what it would install — including modules pulled in because
another one `requires` or `recommends` them, and optional modules it would refresh because
they are already installed — and then the content of the target `CLAUDE.md` that sits
*outside* asdlc markers. For a project install, also read `~/.claude/CLAUDE.md`.

**Check that content for clashes.** This is the one judgment the tool can't make:
- **No clash** — nothing there, or only unrelated content. Go to step 3; the tool keeps it
  untouched.
- **Any clash** — unmarked content that duplicates a rule (e.g. hand-pasted), contradicts
  it, or partially overlaps it (paraphrased, thinner, or extending it). Don't try to
  reconcile the prose. Offer the Human **back up and replace** (`--replace`), or skip:
  - **Back up and replace** — the tool copies the file to `<file>.bak-<timestamp>` and
    writes one that holds only the asdlc blocks. Tell the Human the backup name, and that
    their personal content is in the backup for them to re-add.
  - **Skip** — don't install.

  Never leave two sections saying overlapping things.

## 3. Install

Run the same command without `--dry-run` (add `--replace` only if the Human chose it):

```
node scripts/install.mjs --global
node scripts/install.mjs --project ~/dev/my-app communication-style
```

What it does, so you can explain it:

| type | project scope | global scope |
|------|---------------|--------------|
| `rule` | `<target>/CLAUDE.md` (merged block) | `~/.claude/CLAUDE.md` (merged block) |
| `agent` | `<target>/.claude/agents/<file>` | `~/.claude/agents/<file>` |
| `command` | `<target>/.claude/commands/<file>` | `~/.claude/commands/<file>` |
| `skill` | `<target>/.claude/skills/<dir>/` | `~/.claude/skills/<dir>/` |

- Each rule is wrapped in `<!-- asdlc:<id> START -->`…`END` markers. An existing block is
  replaced in place; a new one is appended. Re-installing updates, never duplicates.
- A `CLAUDE.md` that is about to change is backed up first.
- **Retired rules** (the manifest's `retired` list — rules that became skills or were
  folded back): their old blocks are stripped.
- **Retired skills** (`retiredSkills`): the tool will delete `skills/<id>/` from the scope if
  an older install left it. `asdlc-project` became `asdlc-epic`; `asdlc-ui` went back into
  the `dev-workflow` rule.
- A project install never changes `~/.claude`. If retired blocks or
  `~/.claude/skills/<id>/` directories are still there, the tool says so: they load in
  every session and contradict their replacements. Recommend a **global re-install**.

## 4. Report, then send them to the target project

Relay the tool's output: each module, its type, and where it landed; what was pulled in or
refreshed; what was removed; the backup name if there is one.

Then **remind the user to switch projects.** They ran this from inside the asdlc repo,
which is only the installer — the config now lives in `<target>` (or `~/.claude` for a
global install). Tell them to exit this session and open `<target>` in Claude Code for the
config to take effect. For a global install, a new session anywhere picks it up. To see
whether the on-demand skills load on their machine: `node scripts/check-skill-triggers.mjs`
(it uses Claude).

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
