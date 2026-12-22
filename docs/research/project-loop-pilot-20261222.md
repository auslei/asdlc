From: docs/completed/workflow-sizing-20261223.md (criterion 8, benchmark form).

# Project loop pilot — three-arm benchmark (2026-12-22)

**Question:** on a request that spans several areas, how does the new project loop compare with the previous asdlc and with plain Claude Code?

**Setup:** `bench/run.mjs`, task `t5-project` (tags, export/import and stats on the todo fixture, asked for in one prompt). Opus, unattended, one run per arm. 14 hidden tests judge the result; 7 process checks describe how the work was done.

| Arm | Hidden | Process | New tests | App code + | Doc lines | Turns | Tokens | Min | Est. $ |
|---|---|---|---|---|---|---|---|---|---|
| A — no asdlc | 14/14 | 1/7 | 13 | 210 | 11 | 17 | 0.28M | 2.2 | 0.81 |
| P — previous asdlc (`main`, 42fac14) | 14/14 | 2/7 | 32 | 170 | 83 | 59 | 1.43M | 6.4 | 2.41 |
| B — current asdlc (this branch) | 14/14 | 7/7 | 20 | 176 | 145 | 74 | 2.82M | 9.3 | 3.96 |

"Tokens" is everything the run moved (fresh input, cached input re-read each turn, output) — a rough measure of context carried.

## What each arm did
- **A:** wrote the code and 13 tests, updated the README, and stopped. No plan, no branch, **nothing committed**.
- **P:** one plan, one branch, acceptance tests committed first, two review rounds. This is what its "one request = one plan" rule says.
- **B:** sized the request as a Project and assumed approval (nobody to ask). Wrote a roadmap, then three plans. Built each feature on its own `feature/todo-extras-*` branch, merged each into `project/todo-extras`, moved the plans and roadmap to `docs/completed/`, and left `main` alone for the Human. No Skill call was refused.

## Findings
1. **The project loop works mechanically.** All seven process checks pass.
2. **It bought no correctness here.** Every arm passed every hidden test. The task is small and precisely specified; plain Opus finishes it in two minutes.
3. **It costs more.** B used about 1.6× the dollars and 2× the tokens of P, and about 5× the dollars and 10× the tokens of A.
4. **It did not reduce context carried — it increased it.** B spawned no sub-agents, so one session carried the roadmap and all three features. "Each feature can start from a fresh context" did not happen on its own.
5. **B wrote fewer tests than P** (20 vs 32 new). One run; not enough to call a pattern.

## What this can't tell us
- **Human stops saved.** The run is unattended, so the loop's main promise — one approval and a check-in per milestone instead of two stops per feature — is not measured.
- **Whether checkpoints catch compounding mistakes.** The task has no trap where an early wrong guess hurts a later feature.
- **Variance.** One run per arm.

## The same day's clean check of the other paths (arm B)
| Task | Hidden | What happened | Min | Est. $ |
|---|---|---|---|---|
| t1 fix | 3/3 | No plan, no branch, fixed on `main`, no review | 0.5 | 0.43 |
| t2 feature | 4/4 | One plan, one branch | 3.8 | 1.88 |
| t4 new project | 6/6 | Brainstorm doc, stack doc, 3 backlog items, plan, tests first | 5.4 | 2.18 |

## A benchmark bug found on the way
`--setting-sources project,local` does not keep `~/.claude/CLAUDE.md` out of a run. On a machine with asdlc installed globally, arm A had asdlc and arms B and P had the global copy stacked on the project one. The first pilot run showed it: "plain" Claude wrote a plan and committed acceptance tests first. Each run now writes `claudeMdExcludes` for that file into its own `.claude/settings.local.json`. Every number above is from after the fix; this morning's earlier runs are not.

The README's published A/B numbers come from 2026-12-18. Its arm A wrote no docs, which suggests it was clean, but that was not verified.

## Recommendations
- Ship sizing and the on-demand skills: the Fix and Feature paths behave as intended and the always-on rules are about 30% smaller.
- Treat the project loop as **working but unproven in value**. Use it when a project is too big for one plan, not for three small features.
- Next: make the loop delegate each feature to a sub-agent (`docs/backlog/project-loop-delegation-20261222.md`), then re-run this task and compare tokens.
- A harder task is needed to show a correctness difference — one too large for a single plan, with a dependency trap.
