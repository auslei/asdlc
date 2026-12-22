# Add skills here

Drop an authored skill as `skills/<name>/SKILL.md`, add a `skill` entry to
`manifest.json`, then run `node scripts/check.mjs`. The installer copies it into
the scope's `.claude/skills/`.

A skill directory may hold helper scripts next to `SKILL.md` (see `plugin-diet/diet.mjs`);
the whole directory is copied. Tests for them live in `scripts/`.
