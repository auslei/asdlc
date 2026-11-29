# asdlc — an agentic SDLC config, installed by prompt

A portable, modular config for AI coding agents. Instead of copying one giant global
`CLAUDE.md` onto every machine, you clone this repo and **ask your agent to install
the pieces you want, where you want them** — a single project, or globally.

Works with Claude Code natively, and emits a standard `AGENTS.md` that Codex, Cursor,
Windsurf, Gemini CLI, and Copilot also read.

## Why this exists

Running Claude Code across ~15 repos taught me the model is rarely the bottleneck — how
you frame the work is. This config encodes three habits that make the difference:

- **Objectives over file lists.** Define the motivation, a measurable goal, and how the
  user actually uses it. Nail the *what* and *why*; let the model find the files.
- **Context is the budget.** Keep the main loop light — delegate file-heavy work to
  sub-agents that spend their own context and report back a summary.
- **Loop on the objective.** "Done" means tests green *and* review resolved *and* the
  requirement met — loop until it is. A red state never leaves.

## What's in it

The config is split into small **modules** you install individually (catalog in
[`manifest.json`](manifest.json)):

| Type | What it is | Installs to |
|------|-----------|-------------|
| `rule` | Markdown instructions (the workflow, release process, simplicity ladder, docs layout, …) | the project's instruction file (`CLAUDE.md` / `AGENTS.md` / … — the installer picks) |
| `agent` | Claude Code sub-agents (`test-runner`, `section-implementer`) | `.claude/agents/` |
| `command` | Slash commands (add your own) | `.claude/commands/` |
| `skill` | Authored skills | `.claude/skills/` |

The flagship is the **development workflow** (`dev-workflow` rule): plan first,
delegate by section, inner/outer test loops, confirm before merge — plus the
companion rules it pulls in (`models-per-role`, `docs-layout`). That's the loop it
installs:

```mermaid
flowchart TD
    A["0 · Clarify<br/>motivation · goal · usability"] --> B{"Non-trivial?<br/>(2+ files / new behaviour)"}
    B -->|"single-file fix"| E
    B -->|yes| C["1 · Plan → docs/plans/"]
    C --> D["2 · Confirm + branch"]
    D --> E["3 · Execute sections<br/>delegate to Developers · parallel worktrees"]
    E --> F["4 · Each section writes + passes its own tests"]
    F --> G["5 · Integrate<br/>full suite (Tester) · /code-review"]
    G -->|"red or open findings"| H["Fix: inline or back to Developer"]
    H --> G
    G -->|"green + resolved"| I{"UI change?"}
    I -->|yes| J["Visual check · claude-in-chrome"]
    I -->|no| K
    J --> K["6 · Summarise + commit · ask to merge"]
    K --> L(["Merge to main"])
```

## Install

Clone it, then **prompt your agent** — there's no script to run. Your tool
auto-loads [`AGENTS.md`](AGENTS.md) (the installer brief); it reads that +
`manifest.json` and does the copying.

```bash
git clone <REPO_URL> asdlc && cd asdlc
```

You run this **from inside the asdlc repo** (that's where the installer brief lives), so
name the **target project by path** — not "this project," which would be asdlc itself.
A global install goes to `~/.claude`. Also **say which coding agent** you're setting up
for — that picks the instruction file (`CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, …); if you
don't, it asks. Copy-paste examples (swap in your path):

**Claude Code** — `CLAUDE.md`, plus `.claude/agents/` and `.claude/commands/`:

```text
I'm setting up Claude Code. Install all rules and both agents into my global config.
```
```text
I'm setting up Claude Code. Install the dev-workflow rule into ~/dev/my-app.
```

**Codex (OpenAI)** — writes `AGENTS.md`:

```text
I'm setting up Codex. Install all rules into ~/dev/my-app.
```

**Cursor** — writes `AGENTS.md`:

```text
I'm setting up Cursor. Install all rules into ~/dev/my-app.
```

**Windsurf** — writes `AGENTS.md`:

```text
I'm setting up Windsurf. Install all rules into ~/dev/my-app.
```

**Gemini CLI** — writes `GEMINI.md`:

```text
I'm setting up Gemini CLI. Install all rules into ~/dev/my-app.
```

**GitHub Copilot** — writes `.github/copilot-instructions.md`:

```text
I'm setting up GitHub Copilot. Install all rules into ~/dev/my-app.
```

**Not sure / want it portable** — writes the cross-tool `AGENTS.md`:

```text
Install all rules into ~/dev/my-app, portable across tools.
```

Agents, commands, and skills are Claude-Code-native — on other tools the installer
copies the rules and tells you it skipped the rest.

**After installing, switch projects.** The config lives in your target path now, not in
asdlc — the installer reminds you to exit this session and open the target project (or,
for a global install, just start a new session) for it to take effect.

**How the file gets chosen.** The installer honors a file you name; else appends to an
existing `CLAUDE.md` / `AGENTS.md` / `GEMINI.md`; avoids framework-owned files (e.g.
Next.js's gitignored `AGENTS.md`); else maps the agent you named to its file. It writes
one file and tells you which and why.

**Scopes:** `global` → `~/.claude/`. `project` → the target path you name. Rules merge
with idempotency markers, so re-installing updates in place — it never duplicates.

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
├── scripts/           # check.mjs (validates manifest) · merge.mjs (marked-block merge + test)
│   ── payload (copied OUT to a target scope; never the repo's own instructions) ──
├── rules/             # the workflow, split into installable rule modules
├── agents/            # sub-agent definitions
├── commands/          # slash commands (add your own)
├── skills/            # authored skills (add your own here)
└── extras/            # author's machine-specific settings.json / statusline (not modules)
```

## License

[MIT](LICENSE) — copy, adapt, reuse.
