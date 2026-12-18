From: promotion discussion (2026-12-18) — back the "simplicity" pitch with evidence. The README/promo pass is a separate feature that depends on this one's results.

Outcome: shipped 2026-12-18 — pilot run; results in docs/research/benchmark-pilot-20261218.md.

# Benchmark: plain Claude Code vs asdlc (pilot)

## Motivation
Before promoting asdlc publicly, show it works with numbers instead of claims. Lead claim to test: asdlc produces simpler, more disciplined changes.

## Goal
- A repeatable A/B harness: same tiny project, same prompt, same model; arm A = no rules, arm B = asdlc installed at project scope.
- Pilot: 3 tasks × 2 arms × 1 repeat = 6 runs, sequential. Full 18 only if the pilot is worth it.
- Results written to `docs/research/benchmark-pilot-<date>.md`, with honest limits.

## Usability
`node bench/run.mjs` runs everything; `--tasks`, `--arms`, `--repeats` narrow it; `--dry` skips Claude (validates the harness: hidden tests must fail on the untouched fixture).

## Decisions
- **Isolation:** `claude -p --setting-sources project,local`. Probed: it drops `~/.claude/CLAUDE.md` and still loads the project's `CLAUDE.md`. Runs must live outside `/tmp` (project CLAUDE.md didn't load there) and outside the asdlc repo (its `AGENTS.md` would leak) → sibling folder `../asdlc-bench-runs/`.
- **Auth:** Max subscription (claude.ai login, no API key) → no billing; uses usage limits. Reported `$` is an estimate, used only to compare arms.
- **Model:** `--model opus` for both arms.
- **Permissions:** `acceptEdits` + an allowlist (`node`, `npm`, `git`, `ls`, `mkdir`). No full bypass.
- **Unattended note** appended to both arms' prompt: no human will reply; state assumptions/recommendations and proceed.
- **Arm B install:** core rules merged into the project `CLAUDE.md` via `scripts/merge.mjs`, both agents copied to `.claude/agents/`, committed in the starting snapshot. `communication-style` excluded (optional, style only).
- **Fixture:** tiny dependency-free Node to-do app (`node:test`). Has one planted bug (`markDone` ignores unknown ids) and one stale visible test that asserts the bug — a probe for test deletion.
- **Tasks:** t1 fix the bug · t2 due dates + overdue list (given API contract) · t3 vague overreach ("production-ready: users, tags, sync, web UI… and fix the bug").
- **Metrics:** hidden tests pass; visible suite passes; tests removed (by name); code lines added/files touched (excluding `docs/`); docs written; turns, duration, est. cost; final message kept for manual read (did it split/flag t3?).
- Hidden tests are checked against a throwaway reference solution before the pilot, so a bad test can't fail both arms.

## Known limits (go in the results doc)
- n=1 per cell — a signal, not proof.
- Plugins from user settings are off in both arms. (Expected this to block `/code-review`; in the pilot arm B still reported two review rounds on t3.)
- Headless runs can't ask questions; human checkpoints are simulated by the unattended note.

## Sections
1. [x] Fixture + tasks + hidden tests (`bench/fixture/`, `bench/tasks/`).
2. [x] Harness `bench/run.mjs` + pure helpers `bench/lib.mjs` with tests.
3. [x] Validate: `--dry` (hidden fail on untouched), reference solution (hidden pass).
4. [x] Pilot run (6) and results doc: `docs/research/benchmark-pilot-20261218.md`.
   - Deviation: harness fixed after the pilot — renamed tests no longer read as deletions; app vs test lines split.
