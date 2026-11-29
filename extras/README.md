# Extras — machine-specific, not installable modules

These are the author's personal global files, kept for reference. They are **not**
in `manifest.json` because they're machine-specific and not portable:

- `settings.json` — Claude Code permissions, hooks, status line, enabled plugins,
  marketplaces. Hooks use `$HOME` and call `node` via `PATH`. Paths and plugin
  lists are personal — copy to `~/.claude/settings.json` and edit, don't install blind.
- `statusline.sh` — status line script (machine-role badge + claude-hud).

Third-party plugins (ponytail, hookify, stripe, cloudflare, …) are **not vendored**
here. If you want them, install them through your tool's plugin/marketplace system;
`settings.json` lists which ones the author enables.
