# asdlc — an agentic SDLC config, installed by prompt

A portable, modular config for AI coding agents. Instead of copying one giant global
`CLAUDE.md` onto every machine, you clone this repo and **ask your agent to install
the pieces you want, where you want them** — a single project, or globally.

Works with Claude Code natively, and emits a standard `AGENTS.md` that Codex, Cursor,
Windsurf, Gemini CLI, and Copilot also read.

## What's in it

The config is split into small **modules** you install individually (catalog in
[`manifest.json`](manifest.json)):

| Type | What it is | Installs to |
|------|-----------|-------------|
| `rule` | Markdown instructions (the workflow, release process, simplicity ladder, docs layout, …) | the scope's `CLAUDE.md` **and** `AGENTS.md` |
| `agent` | Claude Code sub-agents (`test-runner`, `section-implementer`) | `.claude/agents/` |
| `command` | Slash commands (author's `as-*` service helpers — examples) | `.claude/commands/` |
| `skill` | Authored skills | `.claude/skills/` |

The flagship is the **development workflow** (`dev-workflow` rule): plan first,
delegate by section, inner/outer test loops, confirm before merge — plus the
companion rules it pulls in (`models-per-role`, `docs-layout`).

## Install

Clone it, then **prompt your agent** — there's no script to run. Your tool
auto-loads [`AGENTS.md`](AGENTS.md) (the installer brief); it reads that +
`manifest.json` and does the copying.

```bash
git clone <REPO_URL> asdlc && cd asdlc
```

Then, in Claude Code (or Cursor / Codex / …):

- *"Install the dev-workflow rule globally."*
  → merges it (and its deps) into `~/.claude/CLAUDE.md`.
- *"Install all rules into this project."*
  → merges every rule into whichever instruction file this project uses (see below).
- *"Install the test-runner agent globally."*
  → copies it to `~/.claude/agents/`.
- *"Install everything, project scope."*
  → the lot, into the current repo.

**The agent picks the instruction file.** For project-scope rules it detects the
target's convention rather than assuming: it appends to an existing `CLAUDE.md` /
`AGENTS.md` / `GEMINI.md` if there is one, avoids framework-owned files (e.g. Next.js's
gitignored `AGENTS.md`), and on a greenfield repo chooses `CLAUDE.md` for Claude Code or
`AGENTS.md` for portability — telling you which and why. Name a file to override.

**Scopes:** `global` → `~/.claude/`. `project` → the repo you're in. Rules merge with
idempotency markers, so re-installing updates in place — it never duplicates.

## Why this shape

- **Pick what you want.** Not everyone wants your whole global config. Modules +
  scopes mean a teammate can take just the workflow, just for one repo.
- **No plugin dependency (for your own stuff).** Your rules, agents, and commands
  ship as plain files — a fresh machine needs no marketplace. (Third-party plugins
  stay external; see [`extras/`](extras/).)
- **Portable.** Rules are plain markdown; the installer can target `AGENTS.md`, the
  standard the other tools read, when that's what the project uses.
- **Extensible.** Add a file + one `manifest.json` entry; `node scripts/check.mjs`
  validates it; the installer picks it up. See the bottom of `AGENTS.md`.

## Repo layout

```
asdlc/
├── README.md          # this file (human-facing)
├── AGENTS.md          # installer brief — auto-loaded; what your agent reads to install
├── manifest.json      # catalog of every installable module
├── scripts/check.mjs  # validates the manifest against the files
│   ── payload (copied OUT to a target scope; never the repo's own instructions) ──
├── rules/             # the workflow, split into installable rule modules
├── agents/            # sub-agent definitions
├── commands/          # slash commands (author's examples)
├── skills/            # authored skills (add your own here)
└── extras/            # author's machine-specific settings.json / statusline (not modules)
```

## License

[MIT](LICENSE) — copy, adapt, reuse.
