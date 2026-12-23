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
- **Code size: no clear difference.** App code was about the same size (t2: B 8 lines smaller; t3: B 6 larger). On t1, B wrote more app code: it also rejected non-numeric ids and wrapped CLI errors.
- **Tests: B writes ~1.5–2× more.** 9/23/26 tests vs 6/13/17.
- **Test discipline: a tie.** Neither arm deleted a test. All four runs that hit the stale test rewrote it to assert the fix — the correct move.
- **Scope on the vague task: both held back.** Neither built accounts, sync or a web UI. Both fixed the bug and built priorities + tags.
- **Where B differs — the work is organised:**
  - t3: bug fix committed on `main` on its own; the feature on its own branch, unmerged, with a plan; each deferred part as a backlog item with a recommendation. A left everything uncommitted on `main` in one change, with one roadmap file.
  - t2: B noticed the unrelated `done` bug, did **not** fix it in the feature, and parked it in `docs/backlog/`. A didn't mention it.
  - B ran two review rounds on t3 and stopped (the cap held).
- **Cost: B is 1.3–3.4× the turns and 2.5–5× the time and estimated spend.** The gap grows with task size (t3: 7.1 min vs 1.4).

## What this means if you're choosing

- **Don't expect simpler code.** On two of these three tasks the code was about the same size as plain Claude Code's; on the bug fix, asdlc wrote more.
- **Expect more organised work.** On the largest task, asdlc committed the bug fix separately, built the feature on its own branch with a written plan, and listed what it put off. On the due-dates task, it noted an unrelated bug for later instead of mixing in a fix. It also wrote more tests on all three tasks.
- **Expect to wait longer and use more.** asdlc took 2.5–5× the time and estimated spend. For a one-line fix, plain Claude Code is enough.

## Limits

- n=1 per cell: a signal, not proof. Costs and line counts vary run to run.
- The tasks are too easy to separate the arms on correctness. A harder task (bigger codebase, a trap that needs planning) would test that.
- Headless: no human answered questions, so checkpoints were simulated ("state your assumption and proceed").
- User plugins were off in both arms.
- The pilot's harness counted a renamed test as removed; fixed after the pilot (`Tests before→after` plus a "names gone — check the diff" note), and app vs test lines are now split.

## Next (recommendation)

Skip the full 18 runs of these tasks — more repeats won't change the picture. If more evidence is wanted, add one harder task where planning should matter, and run that at 3 repeats.

## Run 2 — project level + acceptance tests (2026-12-18)

Tested the `project-level` branch before merge. Raw runs: `../asdlc-bench-runs/202612180402/` and `202612180412/`.

**t4 — new project from a fuzzy idea** (empty folder: "an app to track the books I read… not sure exactly what"). Hidden tests check the *process*: brainstorm doc, stack doc, backlog items, test command in the project's own `CLAUDE.md`, a plan with acceptance criteria, acceptance tests committed before the code. Checked first against a synthetic repo (passes 6/6; tests + code in one commit fails the order check; empty start scores 0/6).

| | Arm A (plain) | Arm B (asdlc) |
|---|---|---|
| Process checks | 0/6 | 6/6 |
| What it did | Built a Python app at once; no docs, nothing committed | brainstorm → stack doc (3 options, chose stdlib Python + SQLite, zero deps) → 5 backlog items → plan + acceptance tests (own commit) → code (on a feature branch) |
| App code | +654 | +244 |
| Own tests (`unittest`) | 14, pass | 27, pass |
| Turns · min · est. $ | 25 · 2.5 · 0.82 | 56 · 7.2 · 2.56 |

**t2 rerun, arm B only — does the project level slow ordinary work?** No: 3.2 min (pilot: 3.4), 31 turns (pilot: 36), hidden 4/4. No brainstorm or stack docs were written — the "clear request skips brainstorming" guard held. It again parked an unrelated issue in the backlog.

**What it shows**
- The new rules are followed end to end, in the right order, unattended.
- On a fresh project, asdlc wrote **~⅓ of the app code** of plain Claude Code, unlike the three tasks above. The smaller scope came from the brainstorm (one core feature built; the rest in the backlog) and the stack choice (stdlib, no framework).
- Cost: ~3× the time on a new project. No extra cost on ordinary feature work.

**Limits:** n=1 again. The harness's own-suite count only sees JS tests, so the Python suites were run by hand (both green). "You pick the stack" was simulated: unattended, B took its own recommendation and said so in the doc.
