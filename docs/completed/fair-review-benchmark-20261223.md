From: docs/research/confirm-plan-benchmark-20261223.md and the README's "not like for like" note. Approved by the Human 2026-12-23, including up to about $15 of runs.

Outcome (2026-12-23): shipped. Right on the first try: asdlc 5 of 5, plain 0 of 5, plain with a review 0 of 5. Mean cost $0.93, $0.51 and $0.82.

# A fairer benchmark: plain Claude Code with a review

**Motivation:** asdlc runs a code review and plain Claude Code didn't, so the cost comparison mixes two things.
**Goal:** show separately what the review adds and what the rest of asdlc adds, in cost, time and correctness.
**Usability:** one README table with three columns that a newcomer can read without explanation.

## Decisions (approved)
- Three setups: plain (A), plain with one review instruction (R), asdlc (B). Same prompt, same scripted Human.
- R's instruction asks for the same medium review as asdlc, with the same limit of two rounds.
- 5 runs of each on `v1-due-dates`, in one session, setups mixed together.
- Bugs left are counted with fixed awkward inputs, written before any of these runs. A clear refusal counts as correct.

## Acceptance criteria
- [x] The bug checks pass on a good app and fail on a naive one.
- [x] All 15 runs reported, failures included; logs show reviews only in R and B.
- [x] The table shows right first try, bugs left, time, cost, times the Human was needed.
- [x] The README's estimates are replaced with measured figures, whichever setup comes out ahead.

## Limits known up front
One small task; 5 runs show large differences only. The light-review idea waits for this.

## Outcome
Results: docs/research/fair-review-benchmark-20261223.md. Code review, one round: 4 findings, all fixed before the runs.

**Deviation:** the repo was switched to `main` mid-run by something outside the benchmark, so the bug checks were run on the saved apps afterwards. Nothing else the runs use differs between the branches.
