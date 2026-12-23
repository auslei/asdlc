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

---

# Second run, same day: all three arms on one prompt

The first table above compares runs from different days and slightly different prompts, and the Epic arm ran the skill before its review fixes. So the task was run again: same prompt, same day, arms A, P and B, one run each. P is asdlc at 42fac14 (before sizing), which handles the request as one plan — the Feature path. Readiness checks (`bench/tasks/t5-project/readiness/`) were written before this run finished.

| | A — plain | P — one plan | B — Epic run |
|---|---|---|---|
| Hidden tests | 14/14 | 14/14 | 14/14 |
| Readiness (7 neutral checks) | 7/7 | 7/7 | 7/7 |
| Epic-shape process checks | 3/7 | 2/7 | 7/7 |
| New tests | 18 | 31 | 38 |
| Code review | none | 2 rounds, 5 of 6 fixed | per feature, 1 bug fixed |
| Sub-agents | 0 | 0 | 3 |
| Turns | 40 | 55 | 70 |
| Tokens | 0.36M | 1.77M | 3.41M |
| Min | 2.4 | 6.8 | 11.8 |
| Est. $ | 0.82 | 2.56 | 4.73 |

## Findings
1. **The prompt's approval lines leaked process into the plain arm.** "Take your epic file as approved … run it through to the hand-over" was enough for plain Claude Code to create a branch, commit once per area and write `docs/epics/…md` with stories, assumptions and out-of-scope. On 2026-12-22, without those lines, the plain arm committed nothing and wrote no record. So a same-prompt run is fair on wording but flatters arm A; a prompt with no hint cannot trigger the Epic path. There is no fully neutral prompt for this comparison.
2. **Readiness does not separate the arms here.** All 7/7. The first version of the "decisions written down" check asked for the words "acceptance criteria" and failed arm A; that was asdlc vocabulary, so it now accepts any wording (criteria, requirements, stories, scope). Recorded here because it changed a score.
3. **Depth does.** New tests 18 / 31 / 38. And a defect: arm A crashes with an unhandled `EPIPE` on `todo export --format csv | head -1` (20,000 todos); P and B do not, because their reviews found it. This check was made after the run, from what the reviews reported, so it is an observation, not a pre-registered test.
4. **The Epic run gained nothing over one plan on this task,** at 1.85× the cost. Same hidden score, same readiness, same number of stops (two). t5 fits in one plan, so by the rule's own fit test it should be a Feature. It only ran as an Epic because the prompt said yes to Epic size.
5. **Run-to-run variance is large.** The Epic arm cost $6.28 / 7.46M tokens in the morning and $4.73 / 3.41M now. One run per arm cannot rank arms that are within 2× of each other.

## What it means
- The measured gain of asdlc over plain Claude Code on an exact-spec task is depth (tests, review-caught defects), for 3–6× the cost.
- The Epic run is working but unproven. Proving it needs a task one plan can't hold.
- The benchmark leaves out what asdlc is mainly for: getting the requirement right before building. Since measured: `docs/research/vague-prompt-benchmark-20261223.md`.

