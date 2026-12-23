From: docs/plans/fair-review-benchmark-20261223.md (later docs/completed/)

# asdlc against plain Claude Code with a review

**Answer:** on this small task, the code review is most of what asdlc adds to the bill. asdlc costs about $0.11 and 10 seconds more than plain Claude Code with a review. For that it was right on the first try in 5 of 5 runs; plain Claude Code was in 0 of 5, with or without a review.

**Setup:** `bench/run.mjs`, task `v1-due-dates`, Opus, bd08d40, 2026-12-23. 5 runs of each setup, five at a time, setups in a different order in each group. Same prompt, same scripted Human. "Plain + review" had one instruction: run the same medium `/code-review` once per feature, two rounds at most.

| | Plain | Plain + review | asdlc |
|---|---|---|---|
| Right on the first try | 0 of 5 | 0 of 5 | **5 of 5** |
| Right in the end | 5 of 5 | 5 of 5 | 5 of 5 |
| Apps with a bug left (10 awkward inputs) | 0 of 5 | 0 of 5 | 0 of 5 |
| Times the Human was needed, per run | 2 | 2 | 2 |
| Tests at the end, mean (5 at the start) | 11.4 | 11.4 | 17.6 |
| Minutes, mean | 1.6 | 2.3 | 2.5 |
| Minutes, each run | 1.6, 1.7, 1.5, 1.4, 1.6 | 2.2, 2.3, 2.0, 2.1, 2.9 | 3.0, 2.2, 2.2, 2.7, 2.2 |
| Est. $, mean | 0.51 | 0.82 | 0.93 |
| Est. $, each run | 0.50, 0.55, 0.51, 0.48, 0.53 | 0.81, 0.79, 0.70, 0.76, 1.04 | 1.20, 0.85, 0.82, 0.96, 0.84 |

Total spend about $11.30, plus small labelling calls.

## Findings
1. **The review did not prevent the wrong first try.** All 10 plain first tries, reviewed or not, missed the same two wishes: due today counts as overdue, and a past date is a typo. A reviewer can't know wishes nobody stated. asdlc listed its guesses in the plan and the Human corrected them.
2. **The review showed no benefit here.** Of the 10 runs with a review, 1 had a finding (asdlc: a repeated `--due` dropped the first date without a word). Plain Claude Code without a review passed every bug check too.
3. **asdlc wrote more tests:** 17.6 against 11.4. Whether they catch more is not measured.
4. **The Human was needed just as often.** Approving a plan replaced rejecting a build.

## Limits
- One small task, 5 runs each. The $0.11 gap is small next to the spread between runs.
- **The scripted Human corrects every wrong guess it is shown.** A real person may miss one. This favours asdlc.
- **The bug checks were too easy to separate the setups.** 16 apps from earlier runs also passed them all. They say nothing about what a review finds in harder code; in an earlier unattended run (`t2-feature`) it found two real input bugs.
- In plain + review, the review ran before the first try. The later correction was not reviewed, as the once-per-feature instruction allows. In one of those runs the first review looked at the wrong code and was run again ($1.04).
- **The repo was switched to `main` by something outside the benchmark partway through.** The rules, prompt, replies and hidden tests are the same on both branches. The bug checks went missing for 10 of the 15 runs, so they were run on all 15 saved apps afterwards. The `Ready` column in the raw results is therefore blank for those 10.
