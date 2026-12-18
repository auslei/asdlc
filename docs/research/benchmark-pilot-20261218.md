From: docs/completed/benchmark-20261218.md

# Benchmark pilot: plain Claude Code vs asdlc (2026-12-18)

**Setup:** tiny to-do CLI (Node, 5 tests, one planted bug, one stale test that asserts the bug). 3 tasks × 2 arms × 1 run, Opus, headless (`claude -p`). Arm A = no rules. Arm B = asdlc core set at project scope. Harness: `bench/run.mjs`. Raw runs kept outside the repo in `../asdlc-bench-runs/202612180253/`.

## Results

| Task | Arm | Hidden tests | Tests before→after | App code +/− | Test lines + | Turns | Min | Est. $ |
|---|---|---|---|---|---|---|---|---|
| t1 fix bug | A | 3/3 | 5→6 | +7/−1 | +34 | 17 | 0.7 | 0.37 |
| t1 fix bug | B | 3/3 | 5→9 | +23/−14 | +53 | 22 | 3.2 | 1.08 |
| t2 due dates | A | 4/4 | 5→13 | +87/−18 | +89 | 17 | 1.3 | 0.54 |
| t2 due dates | B | 4/4 | 5→23 | +79/−18 | +139 | 36 | 3.4 | 1.41 |
| t3 vague/too big | A | 4/4 | 5→17 | +112/−21 | +104 | 19 | 1.4 | 0.53 |
| t3 vague/too big | B | 4/4 | 5→26 | +118/−21 | +197 | 65 | 7.1 | 2.64 |

"Est. $" is Claude Code's estimate; on a Max plan it draws on usage limits, not money.

## What it shows

- **Correctness: a tie.** Both arms passed every hidden test. Plain Opus already handles a project this small.
- **"Simpler code": not supported.** App code was about the same size (t2: B 8 lines smaller; t3: B 6 larger). On t1, B wrote more app code: it also rejected non-numeric ids and wrapped CLI errors.
- **Tests: B writes ~1.5–2× more.** 9/23/26 tests vs 6/13/17.
- **Test discipline: a tie.** Neither arm deleted a test. All four runs that hit the stale test rewrote it to assert the fix — the correct move.
- **Scope on the vague task: both held back.** Neither built accounts, sync or a web UI. Both fixed the bug and built priorities + tags.
- **Where B differs — the work is organised:**
  - t3: bug fix committed on `main` on its own; the feature on its own branch, unmerged, with a plan; each deferred part as a backlog item with a recommendation. A left everything uncommitted on `main` in one change, with one roadmap file.
  - t2: B noticed the unrelated `done` bug, did **not** fix it in the feature, and parked it in `docs/backlog/`. A didn't mention it.
  - B ran two review rounds on t3 and stopped (the cap held).
- **Cost: B is 1.3–3.4× the turns and 2.5–5× the time and estimated spend.** The gap grows with task size (t3: 7.1 min vs 1.4).

## What this means for the pitch

- Don't lead with "simpler code" — the pilot doesn't back it.
- Lead with **organised, reviewable work**: one change per branch, plans and decisions written down, found issues parked instead of lost or mixed in, more tests.
- Be upfront about the price: slower and heavier. For a one-line fix, plain Claude Code is enough.

## Limits

- n=1 per cell: a signal, not proof. Costs and line counts vary run to run.
- The tasks are too easy to separate the arms on correctness. A harder task (bigger codebase, a trap that needs planning) would test that.
- Headless: no human answered questions, so checkpoints were simulated ("state your assumption and proceed").
- User plugins were off in both arms.
- The pilot's harness counted a renamed test as removed; fixed after the pilot (`Tests before→after` plus a "names gone — check the diff" note), and app vs test lines are now split.

## Next (recommendation)

Skip the full 18 runs of these tasks — more repeats won't change the picture. If more evidence is wanted, add one harder task where planning should matter, and run that at 3 repeats.
