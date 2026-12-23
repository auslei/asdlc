# Make "confirm the plan" reliable

Outcome (2026-12-23): shipped. asdlc showed its plan and waited in 10 of 10 benchmark runs (2 of 3 before). Follow-up: docs/backlog/faster-feature-20261223.md.

From: docs/research/vague-prompt-benchmark-20261223.md (finding 3). Approved by the Human 2026-12-23, including the benchmark spend.

**Motivation:** in 1 of 3 benchmark runs, asdlc built before you had seen its plan, and got it wrong.
**Goal:** in 10 of 10 fresh runs, no app code is written before the plan is shown and answered.
**Usability:** you see a short plan, riskiest guesses first, and reply "go" or correct it.

## Likely cause
The rule contradicts itself. The sizing section says "Only Epic needs a yes first". Step 2 says to confirm every Feature, but never says to stop and wait. I can't prove this caused the skipped run.

## Decisions (approved)
- **A correction counts as a yes.** If you only correct the plan, asdlc updates it and starts. It asks again only if your correction changes the scope.
- **Small Features stop too.** Only a Fix goes straight through.
- **It goes ahead without a yes in three cases:** you already approved the plan, you said to skip the check, or you said nobody will reply. It then states its assumptions.
- **Wording only, no hard block.** This makes skipping less likely, not impossible. If a run still skips, I'll report it and recommend a hook that blocks edits.
- **No general rewrite of the workflow rule.** I'll trim only enough to fit the size limit. The wider clean-up stays separate, so the benchmark tests one change.

## Changes
1. `rules/dev-workflow.md`, sizing: replace "Only Epic needs a yes first" with "Epic size needs a yes before you start; a Feature's plan needs one at step 2".
2. `rules/dev-workflow.md`, step 2: show the plan, riskiest assumptions first, then the acceptance criteria. Ask, then end the turn. No code, tests or branch until the Human answers. Saving a plan file is not a yes.
3. Trim to stay within 17,500 characters (17,481 now). First to go: the aside about session transcripts.
4. `README.md`: update the "fault in asdlc" note with the new result, whatever it is.

## Acceptance criteria
- A new check script fails on today's rule and passes on the new one: explicit stop, the three exceptions, no "Only Epic needs a yes".
- All existing check scripts pass, including the size limit.
- `v1-due-dates`, new rule, 10 runs: 10 of 10 show the plan and wait. I'll read each saved conversation, not just the labels.
- `t2-feature`, unattended, 1 run: it still builds without waiting.

## Benchmark cost
About $16 in total, and roughly 45 minutes of running. The backlog suggested 5 runs each of the old and new rules. I recommend 10 of the new one: if it still skipped 1 time in 3, 5 clean runs would happen by luck about 13% of the time, 10 clean runs about 2%.

## Order
Branch, failing check, rule edit, check scripts, code review, benchmark, README and write-up. Then I ask you about merging and reinstalling globally.

## Outcome
- [x] New check script failed on the old rule, passes on the new one.
- [x] All 10 check scripts pass; rules total 17,452 characters.
- [x] 10 of 10 `v1-due-dates` runs showed the plan and waited.
- [x] `t2-feature`, unattended, built without waiting.
- Code review, one round: 3 findings, all fixed and covered by the checks where they changed the stop.

**Deviations:** added after review: the Human's yes is recorded in the plan file, and only a plan with that record is resumed in a later session. More text than the transcripts aside was trimmed (repeats in steps 0, 1, 2 and 6).

Results: docs/research/confirm-plan-benchmark-20261223.md
