From: docs/plans/scope-control-20261218.md (Feature B, order 2 of 2, independent of A)

# Move on-demand rules into skills

**Why:** every rule loads into every session, sub-agents included. Two are only needed on demand:
- `production-releases` (~33 lines) — only when cutting a release.
- `repo-claude-md-guidance` (~17 lines) — only when editing a CLAUDE.md.

**Idea:** turn each into a skill (`skills/<name>/SKILL.md`) whose description triggers on those moments. Leave a one-line pointer in the rules.

**Open points:**
- Migration: existing installs hold the old rule blocks. Reinstall must remove them (`merge.mjs <file> <id> --remove`) — the installer brief (AGENTS.md) needs a step for renamed/retired modules.
- `dev-workflow` and `docs-layout` reference "Production releases" by name — update the references.
- `manifest.json`: change type to `skill`, update `requires`.
