# Setup

asdlc ships as plain files and depends on **no third-party plugins**. A few workflow
steps do invoke tooling that's packaged with Claude Code (its official marketplace or
built in) — that's fine, since asdlc only targets Claude Code. This page lists what to
set up, and in what order, before you install.

## Dependencies & install order

Set these up **before** installing asdlc, top to bottom:

| Dependency | Kind | Needed for | Install |
|------------|------|-----------|---------|
| **Node.js** | host tool | `scripts/merge.mjs` (install) + `scripts/check.mjs` (manifest) | your package manager |
| **git** | host tool | `dev-workflow` branching, `production-releases` | your package manager |
| **`gh`** (authenticated) | host tool | release + PR steps | install, then `gh auth login` |
| **`code-review`** | Claude plugin (official marketplace) | `dev-workflow` step 5 runs `/code-review` | `/plugin install code-review@claude-plugins-official` |
| **claude-in-chrome** | built into Claude Code, opt-in | UI visual check at step 5 — **UI projects only** | see below |

Order: host tools (Node, git, `gh`) → the `code-review` plugin → install asdlc → opt into
claude-in-chrome if you do front-end work. Everything else is optional (see **Optional
plugins**).

**Why these and not more:** asdlc leans on `/code-review` for the step-5 review pass and
claude-in-chrome for the UI check instead of reinventing them, because both ship with
Claude Code. Simplicity enforcement is *not* a dependency — the always-on `simplicity-yagni`
rule covers it in plain markdown, and `/code-review` surfaces simplification findings during
the review pass. So no simplicity plugin (e.g. ponytail) is needed.

## Visual validation — claude-in-chrome (opt-in)

`dev-workflow` step 5 and the `frontend-design` rule validate UI changes in a real browser
via claude-in-chrome. It is **not enabled by default** — you turn it on:

1. **Install the Claude Chrome extension** from the Chrome Web Store (works in Chrome,
   Edge, Brave, Arc, Vivaldi, Opera).
2. **Enable it in Claude Code**: start with `claude --chrome`, or run `/chrome` in a
   session and choose to enable it for future sessions. Claude will prompt to install the
   extension on first use if it's missing.
3. **Approve access**: answer "Yes, use my browser" when asked, and approve per-site
   permissions when Claude requests browser actions. Manage sites and reconnect via
   `/chrome`. Disable for one session with `claude --no-chrome`.

**Caveats:** not supported on WSL; requires a direct Anthropic plan signed in via `/login`
(not API keys, not Bedrock/Vertex/Foundry); off by default under HIPAA and unavailable
under Zero Data Retention. When enabled, the `mcp__claude-in-chrome__*` tools load
automatically.

**Alternatives** if you can't use it: the `playwright` or `chrome-devtools-mcp` plugins give
headless browser automation for the same visual check.

## Optional plugins

Genuinely optional — the workflow runs without them, but these pair with it. The
`code-review` plugin and claude-in-chrome are **not** here; they're in **Dependencies &
install order** above because the rules invoke them directly. Install:

```bash
/plugin install <name>@<marketplace>          # in a session
claude plugin install <name>@<marketplace>    # from the shell
```

All below are on Anthropic's official marketplace (`claude-plugins-official`):

| Plugin | Why it pairs |
|--------|--------------|
| `github` | convenience wrapper over the `gh` branch / PR / release steps |
| `frontend-design` | matches the `frontend-design` rule |
| `claude-md-management` | matches the `repo-claude-md-guidance` rule |
| `context7` | current library docs while implementing |
| `remember` | session continuity across `/clear` |
| `hookify` | turn repeated corrections into guardrails |
| `skill-creator` | author new skills to install via asdlc |
| `code-simplifier` | ad-hoc simplification sweeps (the `simplicity-yagni` rule + `/code-review` already cover the default flow) |

(A simplicity plugin such as `ponytail` is deliberately **not** used — the always-on
`simplicity-yagni` rule plus `/code-review` cover simplicity in plain files, with no
plugin to install.)

Plugins and marketplaces live in `settings.json`:

```json
{
  "enabledPlugins": { "code-review@claude-plugins-official": true },
  "extraKnownMarketplaces": {
    "my-marketplace": { "source": { "source": "github", "repo": "owner/repo" } }
  }
}
```

Add a custom marketplace with `/plugin marketplace add <owner/repo | url | ./path>`.
