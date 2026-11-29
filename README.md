# asdlc — an agentic SDLC config for Claude Code, installed by prompt

A modular Claude Code config. Instead of copying one giant global `CLAUDE.md` onto every
machine, you clone this repo and **ask Claude Code to install the pieces you want, where
you want them** — a single project, or globally.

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
| `rule` | Markdown instructions (the workflow, release process, simplicity ladder, docs layout, …) | the scope's `CLAUDE.md` (merged block) |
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

### Where's the Orchestrator?

The workflow has three roles. Only two of them are files in `agents/`:

| Role | What it is | Where its instructions live |
|------|-----------|-----------------------------|
| **Orchestrator** | Your main Claude Code session | the `rules/` modules, merged into `CLAUDE.md` |
| **Developer** | Sub-agent | `agents/section-implementer.md` |
| **Tester** | Sub-agent | `agents/test-runner.md` |

There's no `orchestrator.md` on purpose:

- **It's the session you're already in.** `CLAUDE.md` loads every time, so no launching is needed.
- **It can't be a sub-agent.** Sub-agents can't ask you questions or start other sub-agents. The Orchestrator has to do both.

The Orchestrator also owns every doc that sticks around: plans, release notes, and `README.md` updates.
Sub-agents never write docs. They hand back a report, and the Orchestrator writes it up.

### What it creates in your project

Everything the workflow produces, and where it lives. The Orchestrator writes all of it. Sub-agents only write code and tests.

**Installed config** (once, by the installer):

| Artefact | Location |
|----------|----------|
| Rules | `CLAUDE.md`, inside `<!-- asdlc:<id> -->` blocks |
| Sub-agents | `.claude/agents/*.md` |
| Commands / skills | `.claude/commands/`, `.claude/skills/` |

**Docs** (per change or release, all named `<slug>-<yyyymmdd>.md`):

| Artefact | Location | Created when |
|----------|----------|--------------|
| Plan + decisions | `docs/plans/` | Step 1, for any non-trivial change |
| Audit log | the `## Log` section at the end of the plan | Each time a sub-agent reports, plus the Orchestrator's own decisions |
| Finished plan (with its log) | `docs/completed/` (renamed with the completion date) | When the work ships |
| Release notes | `docs/releases/vX.Y.Z-<yyyymmdd>.md` | On each release |
| Backlog items | `docs/backlog/` | Work that's scoped but not started |
| Research | `docs/research/` | Findings and surveys, kept permanently |
| Runbooks / catalogs | `docs/ops/` (plain names, updated in place) | As needed |
| README updates | `README.md` | Step 6, when user-facing behaviour changes |

**Git** (in the repo history):

| Artefact | Where |
|----------|-------|
| Feature branch | one per planned change, e.g. `my-feature` |
| Commits | on the branch, at step 6 |
| Temporary worktrees | `.claude/worktrees/`, for parallel sub-agents, cleaned up after merge |
| Version tags | `vX.Y.Z` (fixed), plus `prod` (moved to what's live) |
| GitHub release | from the release notes, if the repo has a GitHub remote |

**Outside the repo** (built into Claude Code, not created by asdlc):

| Artefact | Location |
|----------|----------|
| Full session transcripts, sub-agents included | `~/.claude/projects/<project>/*.jsonl` |

**Tracing a problem:** start with the plan's `## Log`. It's the short version. Go to the session transcripts when you need the exact detail.
Sub-agents don't message each other. They all report to the Orchestrator, so every decision passes through one place.

## Install

Clone it, open it in Claude Code, and say what to install — there's no script to run.
Claude Code auto-loads [`AGENTS.md`](AGENTS.md) (the installer brief); it reads that +
`manifest.json` and does the copying.

```bash
git clone https://github.com/auslei/asdlc.git && cd asdlc
```

You run this **from inside the asdlc repo** (that's where the brief lives), so a project
install needs the **target project's path** — "this project" would be asdlc itself. A
global install goes to `~/.claude`. Copy-paste examples:

```text
Install all rules and both agents into my global config.
```
```text
Install the dev-workflow rule into ~/dev/my-app.
```
```text
Install everything into ~/dev/my-app.
```
```text
What's available to install?
```

Rules merge into `CLAUDE.md` with idempotency markers, so re-installing updates in place —
it never duplicates. `dev-workflow` auto-pulls the `test-runner` and `section-implementer`
agents it relies on.

### Installing into a project that already has a `CLAUDE.md`

That's fine. Your file is kept:

- **Your content stays put.** Each rule is added at the end, between `<!-- asdlc:<id> START/END -->` markers.
- **Re-installing updates only the marked blocks.** Anything outside the markers is never touched.
- **Uninstalling removes only the marked block.**

Before merging, the installer checks your existing `CLAUDE.md` (and the global one) for clashes:

- **Duplicates:** the same rule already pasted in by hand, without markers. You choose: replace your copy with the managed block, or skip the module.
- **Contradictions:** your file says one thing and the rule says another (for example "commit straight to main" vs "branch first"). It lists them and asks which one wins. It never edits your own text silently.

Tip: install shared rules **globally** and keep only repo-specific notes in the project `CLAUDE.md`. That way they never duplicate.

**After installing, switch projects.** The config lives in your target path now, not in
asdlc — the installer reminds you to exit this session and open the target project (or, for
a global install, just start a new session) for it to take effect.

Some rules lean on external tools (`gh` for releases, `claude-in-chrome` for UI validation)
and pair with a few plugins. See **[`SETUP.md`](SETUP.md)** for prerequisites, enabling
claude-in-chrome, and the recommended-plugins list.

## Why this shape

- **Pick what you want.** Not everyone wants your whole global config. Modules +
  scopes mean a teammate can take just the workflow, just for one repo.
- **No plugin dependency.** Your rules, agents, and commands ship as plain files — a
  fresh machine needs no marketplace. (Third-party plugins stay external and optional;
  see [`SETUP.md`](SETUP.md).)
- **Extensible.** Add a file + one `manifest.json` entry; `node scripts/check.mjs`
  validates it; the installer picks it up. See the bottom of `AGENTS.md`.

## Repo layout

```
asdlc/
├── README.md          # this file (human-facing)
├── AGENTS.md          # installer brief — auto-loaded; what your agent reads to install
├── SETUP.md           # prerequisites, claude-in-chrome, recommended plugins
├── manifest.json      # catalog of every installable module
├── scripts/           # check.mjs (validates manifest) · merge.mjs (marked-block merge + test)
│   ── payload (copied OUT to a target scope; never the repo's own instructions) ──
├── rules/             # the workflow, split into installable rule modules
├── agents/            # sub-agent definitions
├── commands/          # slash commands (add your own)
└── skills/            # authored skills (add your own here)
```

## License

[MIT](LICENSE) — copy, adapt, reuse.
