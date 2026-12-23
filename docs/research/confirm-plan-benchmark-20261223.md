From: docs/plans/confirm-plan-20261223.md (later docs/completed/)

# Does asdlc now wait for a yes before building?

**Answer:** yes, in 10 of 10 runs with the new wording. With the old wording it was 2 of 3. All 10 were also right on the first try; before, 2 of 3 were.

**Setup:** `bench/run.mjs`, asdlc at c035c59, Opus, task `v1-due-dates` with the scripted Human, 10 runs, six processes at once. The opening message of each run was checked by hand: each presents a plan and ends by asking for a go-ahead. No app code had changed at that point in any run.

| | Old wording (3 runs) | New wording (10 runs) |
|---|---|---|
| Showed the plan and waited | 2 of 3 | 10 of 10 |
| Right on the first try | 2 of 3 | 10 of 10 |
| Times the Human was needed, per run | 2 | 2 |
| Mean time | 4.3 min | 2.8 min |
| Mean est. cost | $1.37 | $0.96 |

**Unattended:** `t2-feature`, 1 run, built without waiting, as it should. Hidden tests 4 of 4, 2.8 min, $1.41.

Total spend about $11, plus small labelling calls.

## Where the time goes
Mean per run, from the session logs of the 10 runs:

| Step | Seconds | Share |
|---|---|---|
| Read the code and write the plan | 19 | 11% |
| Tests, build, docs, wrap-up | 89 | 53% |
| Code review | 56 | 33% |
| Running commands and tests | 5 | 3% |

8 runs had one review and 2 had two. Next step: `docs/backlog/faster-feature-20261223.md`.

## Limits
- **It is still wording, not a block.** If it still skipped 1 time in 3, ten clean runs would happen by luck about 2% of the time. A rarer skip could go unseen: at 1 in 10, ten clean runs would happen about 35% of the time.
- **Time and cost were not a same-session comparison.** The old wording was not rerun, and more processes ran at once here. Don't credit the drop to the wording alone.
- One small task, and the scripted Human corrects every wrong assumption it is shown.
