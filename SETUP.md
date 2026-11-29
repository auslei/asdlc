# Setup

asdlc's rules install and run without any of this, but a few steps lean on external
tools. Set up what you need:

## Prerequisites

- **Node.js** — `scripts/merge.mjs` (the install step) and `scripts/check.mjs` (manifest
  validation) run on it.
- **git + `gh` (GitHub CLI, authenticated)** — the `dev-workflow` branch/PR steps and the
  `production-releases` flow drive git and `gh`. Run `gh auth login` once.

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

## Recommended plugins

Not required — but these pair with the workflow the rules describe. Install:

```bash
/plugin install <name>@<marketplace>          # in a session
claude plugin install <name>@<marketplace>    # from the shell
```

All below are on Anthropic's official marketplace (`claude-plugins-official`):

| Plugin | Why it pairs |
|--------|--------------|
| `code-review` | `dev-workflow` step 5 runs `/code-review` |
| `github` | the branch / PR / release steps drive `gh` |
| `frontend-design` | matches the `frontend-design` rule |
| `claude-md-management` | matches the `repo-claude-md-guidance` rule |
| `context7` | current library docs while implementing |
| `remember` | session continuity across `/clear` |
| `hookify` | turn repeated corrections into guardrails |
| `skill-creator` | author new skills to install via asdlc |
| `code-simplifier` | simplification passes |

The author also runs stack/personal plugins (`cloudflare`, `stripe`, `typescript-lsp`,
`ui-ux-pro-max`, `claude-hud`) and `ponytail` — now folded into the `simplicity-yagni`
rule. The full enabled set and custom marketplaces are in
[`extras/settings.json`](extras/settings.json).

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
