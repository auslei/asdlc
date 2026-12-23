From: docs/completed/fold-ui-install-tool-20261223.md (criterion 11). Numbers from docs/research/epic-run-benchmark-20261223.md.

# Where the workflow spends time and tokens, and what could be a tool (2026-12-23)

**Question:** beyond what shipped today, what else would cut cost or make the workflow more stable — without costing quality?

## Where the cost goes
On the benchmark, a Feature costs about 3× plain Claude Code in dollars and time; an Epic about 6×. Nearly all tokens are cached context re-read turn after turn, so **turns** are the real unit: every extra turn re-reads everything.

| Step | Share (estimate from run logs, not measured per step) | Why |
|---|---|---|
| Code review, up to two rounds | Largest | Each round spawns reviewers and brings back a long findings list into the main session |
| Acceptance tests first, then section tests | Large | Real work; twice the tests of the plain arm |
| Plan and docs | Small | A few turns, short files |
| Always-on rules | Small but everywhere | ~16.5k characters (about 4k tokens) in every session and every sub-agent |

## Options, ranked

| # | Option | Saves | Quality risk | Recommendation |
|---|---|---|---|---|
| 1 | **Second review round looks only at the fixes,** not the whole diff again | Tokens and time: roughly half of round 2 | Low. Round 1 already covered the rest. It is what was done by hand on 2026-12-23 and it still found 10 issues | **Do.** One sentence in step 5 |
| 2 | **Skip the second round when round 1 led to no code change** (findings were docs or wording) | A whole round, sometimes | None | **Do.** Same sentence |
| 3 | **Per-step cost in the benchmark:** read the run's event stream and report turns and tokens for plan, tests, build, review | Nothing directly — it shows where to cut | None | **Do next.** Today the table above is an estimate; every later cut should be measured |
| 4 | **Benchmark arms in parallel** | Wall time for us: a three-arm run drops from about 21 to about 12 minutes | None to results; shares rate limits | Do when the benchmark is next touched |
| 5 | **Epic: keep suite runs and review triage out of the main session** (delegate, bring back a short report) | Epic tokens; the main session ran 70–96 turns | Low | Already in `docs/backlog/epic-run-cost-20261223.md`. Do with that item |
| 6 | **Developer sub-agents on Sonnet for mechanical sections** | Tokens and dollars on the build | **Real.** Weaker section tests and more review findings are likely | Don't, unless a benchmark shows no drop |
| 7 | **Review at low effort for small diffs** | Tokens | Medium. The reviews are where the measured quality gain came from (the `EPIPE` crash) | Don't yet. Revisit with option 3's numbers |
| 8 | **Shrink the always-on rules further** | ~4k tokens × every session and sub-agent | Medium. Moving core steps into skills makes them optional | Don't. The remaining rules are the core loop |

## What could be a tool (deterministic work the model does by reading prose)

| Task | Today | As a tool | Recommendation |
|---|---|---|---|
| Install, upgrade, retired clean-up | Prose in `AGENTS.md` | `scripts/install.mjs` | **Done** in this change |
| "Do the skills load?" | A manual check | `scripts/check-skill-triggers.mjs` | **Done** in this change |
| Finish a plan: move to `docs/completed/` with today's date, fix every link to it | By hand; links were missed and patched twice on 2026-12-23 | A small script shipped with the workflow | **Do.** Small, and it failed in practice. Needs a home in the target project — a skill can carry a script, as `plugin-diet` does |
| Epic state: which epic branch is open, which feature is next, which anchors are pending | The model reads the epic file and `git branch` | A script in the `asdlc-epic` skill that prints the state | Do when the Epic gets its first real use. Most of review round 2's findings were about this state being misread |
| "Suite green except pending anchors" | The model compares test output with a list | Same script: run the suite, subtract the list | With the item above |
| Tests committed before code | Trust | A git-history check (the benchmark already has one) | Later. Useful as a hand-over check for an Epic |
| Size budget for the rules | A test in this repo | — | Already a tool |

## Not worth doing
- **Hooks that force a skill to load.** The probe on 2026-12-23 showed occasion-named skills load on a machine with well over a hundred skills listed.
- **A tool that judges clashes in an existing `CLAUDE.md`.** That is reading, not mechanics.
