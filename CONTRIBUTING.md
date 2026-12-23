# Contributing to asdlc

Contributions are welcome — new rules, sub-agents, commands or skills, fixes, and docs.
asdlc is a set of small, self-contained modules, so most contributions are **one file plus
one `manifest.json` entry**.

## Add a module

1. Drop the file(s) into `rules/`, `agents/`, `commands/`, or `skills/`.
2. Add one entry to [`manifest.json`](manifest.json): `id`, `type`, `title`, `description`,
   `source`, `requires`, `defaultScope`. Add `"optional": true` only if it's a personal
   preference, not part of the core workflow.
3. Run `node scripts/check.mjs` to confirm the manifest is consistent.

The installer picks it up automatically. See [`AGENTS.md`](AGENTS.md) for how modules install
and merge into a target config.

## Guidelines

- **Keep modules small and single-purpose.** One rule, one idea — the set works because each
  piece is easy to read and edit.
- **Rules state a goal, key requirements and guardrails**, not long prose. More text mostly
  adds noise.
- **Test your change** by installing it into a throwaway project and running it before you
  open a PR. Before pushing, run the repo's checks:
  `node scripts/check.mjs && node scripts/test-merge.mjs && node scripts/test-attribution.mjs && node scripts/test-plugin-diet.mjs && node scripts/test-workflow-sizing.mjs && node scripts/test-epic.mjs && node scripts/test-install.mjs && node scripts/test-confirm-plan.mjs && node bench/test-lib.mjs && node bench/test-converse.mjs`.
- **Changing workflow rules?** `node bench/run.mjs` compares plain Claude Code with asdlc
  on a small project (it uses your Claude usage; `--dry` checks the harness for free).
- **Match the existing voice** of the rule you're touching.

## Pull requests

Open a PR against `main` with a short note on what the module does and why. Keep the diff
focused. Bug fixes and doc improvements are as welcome as new modules.

## License

By contributing, you agree your contribution is licensed under the repo's [MIT](LICENSE) licence.
