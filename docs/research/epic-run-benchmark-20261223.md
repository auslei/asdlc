From: docs/completed/epic-run-20261223.md (criterion 10). Earlier run of the same task: docs/research/project-loop-pilot-20261222.md.

# Epic run — benchmark check (2026-12-23)

**Question:** does the Epic run keep quality and cost fewer tokens than the project loop it replaces?

**Setup:** `bench/run.mjs`, arm B (this branch at e4bbb4f, before the review fixes), Opus, unattended, one run per task. The t5 prompt now carries the Human's yes to Epic size, so it is not word-for-word the prompt of 2026-12-22.

| t5, arm | Hidden | Process | New tests | Sub-agents | Turns | Tokens | Min | Est. $ |
|---|---|---|---|---|---|---|---|---|
| Project loop (2026-12-22) | 14/14 | 7/7 | 20 | 0 | 74 | 2.82M | 9.3 | 3.96 |
| **Epic run (today)** | 14/14 | 7/7 | 51 | 3 | 96 | **7.46M** | 16.8 | 6.28 |
| Previous asdlc, one plan (2026-12-22) | 14/14 | 2/7 | 32 | 0 | 59 | 1.43M | 6.4 | 2.41 |

## Answer
- **Quality held.** 14/14 hidden tests, and the process is the Epic shape: one epic file with anchors and a decision log, anchored tests committed before any code, three feature branches each built by a `section-implementer` and merged into `epic/…`, `main` untouched.
- **The token target was missed, by a lot.** 7.46M against a target of "under 2.82M". 6.85M of that is cached context re-read; fresh output was 0.10M. In dollars it is 1.6× the project loop and 2.6× the one-plan run.
- **It did more work, not the same work cheaper.** 51 new tests against 20, and two review rounds per feature. The reviews found real things (CSV quote handling, byte-order marks, `__proto__` as a tag name) that no hidden test asks for.

## What this shows
1. **Delegating the build did not shrink the main session.** The Orchestrator still ran 96 turns: acceptance tests, suites, six review rounds, merges. Each sub-agent then added its own context on top.
2. **Per-feature review is the likely main cost.** Three features × two rounds. One review of the whole Epic at the end would be cheaper, but findings would land late — a quality trade, so it was not made.
3. **The permissions pre-flight is needed.** The run wanted a manual CLI check, needed `/tmp`, had no permission, and skipped it. Attended, that would have been a stalled run.
4. **Parking of side findings works.** It wrote `docs/backlog/csv-formula-injection-…md` instead of widening the Epic.

## The other paths (arm B, same run)
| Task | Hidden | What happened | Min | Est. $ |
|---|---|---|---|---|
| t1 fix | 3/3 | No plan, fixed on `main`, stale test rewritten | 1.5 | 0.73 |
| t2 feature | 4/4 | One plan, one branch | 3.2 | 1.50 |

Same behaviour as 2026-12-22 (0.5 min / $0.43 and 3.8 min / $1.88). The differences are within what one run each can show.

## Limits
- One run per arm. The task is small and exact, so it cannot show a correctness gain.
- Unattended: the pre-flight's questions went unanswered, and attention saved is not measured.

## Recommendation
Treat the Epic run as **more thorough and unattended, not cheaper**. Cost tuning is its own piece of work: `docs/backlog/epic-run-cost-20261223.md`.
