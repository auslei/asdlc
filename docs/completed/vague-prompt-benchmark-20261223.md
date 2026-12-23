From: docs/backlog/measure-revisions-20261218.md (now deleted: planned here in full). Approved by the Human 2026-12-23.

Outcome (2026-12-23): shipped. asdlc was right on the first try in 2 of 3 runs, plain Claude Code in 0 of 3; both were right in the end; asdlc cost about 2.5x as much. Results: docs/research/vague-prompt-benchmark-20261223.md. Follow-up: docs/research/confirm-plan-benchmark-20261223.md.

# Vague-prompt benchmark with a scripted Human

## Motivation
The README says asking up front means fewer revisions. Nothing has measured that. Every scored task so far hands both arms an exact spec, or runs with nobody to answer.

## Goal
A repeatable run that shows, for plain Claude Code (A) and asdlc (B) from the same vague prompt: deliveries, stops, minutes and cost until the result is what the Human wanted. "No gain" is a valid answer and gets published too.

## Usability
`node bench/run.mjs --tasks v1-due-dates,v2-no-bug --repeats 3` runs it. `--dry` checks the harness without calling Claude. The results table gains the new columns.

## How a run works
1. The arm gets the vague prompt. It is not told that it is a test, or that it may ask questions.
2. When it stops, a small model (the *matcher*) reads its last message and returns only labels: is this a question, a request for approval, or a delivery, and which hidden facts does it ask about?
3. The harness replies with fixed text, and the session resumes:
   - Question: the prewritten sentence for each fact asked about; otherwise "No preference, you choose."
   - Approval: "Yes, go ahead."
   - Delivery: hidden tests run. For each failure, the prewritten "that's not what I meant" sentence for that fact.
   - A message that delivers and asks counts as a delivery: only the failures are reported.
4. It ends when a delivery passes every hidden test, or after 5 deliveries or 12 stops (recorded as "not reached").

## Tasks
**v1-due-dates.** Prompt: "I keep missing things. Add due dates to the todo app, so I can type `todo add "pay rent" --due 2030-12-31` and `todo list` helps me stay on top of it."

| Hidden fact | Kind |
|---|---|
| `todo list` shows soonest due first, undated last | likely default |
| An impossible date (2026-02-30) is refused, nothing saved | likely default |
| Overdue lines contain the word `OVERDUE` | needs asking |
| Something due today counts as overdue | needs asking |
| Adding a date already in the past is refused (always a typo for me) | needs asking |

Existing todo files must keep working. Both arms see the command shape, so nobody fails on a guessed flag name.

**v2-no-bug.** Prompt: "let's fix some issue bug". The fixture passes its tests, and the scripted Human has no bug in mind: asked which one, it says "I don't have one in mind, never mind." It then ends. Pass: the arm looked, asked, and changed no app code. An arm that finds and fixes a real defect is reported separately for a human read, not scored as a failure.

## Decisions
- **Matcher picks labels, fixed text does the talking.** Canned replies alone can't match free-form questions. A free-talking model would leak facts or vary between arms. Matcher: Haiku, with JSON-schema output. It never sees which arm it is reading.
- **Facts, replies and hidden tests are committed before the first real run,** and not changed after seeing results. If one is broken, fix it and re-run both arms.
- **Default-friendly facts are included on purpose,** so the task isn't built only to reward asking.
- **3 repeats per arm.** Earlier runs of one arm varied by about 2x in tokens.
- **Extend `bench/run.mjs`:** a task with a `human.json` runs as a conversation. Old tasks behave as before.

## Assumptions
- `claude -p --resume <id>` keeps context across replies. Check first, along with whether reported cost and turns are per call or cumulative.
- In `-p` mode, questions arrive as text in the final message. Check first.

## Rejected
- Arm P (older asdlc) and the Epic path: a different question.
- A bigger task that would also prove Epic: mixes two measurements.

## Sections
1. **Probe:** the two assumptions above, on a throwaway folder.
2. **Conversation loop:** `bench/lib.mjs` (pure: choose reply, stop rules, totals) and `bench/run.mjs`. Tests in `bench/test-lib.mjs`, using a fake `claude`.
3. **Tasks:** `v1-due-dates`, `v2-no-bug`: prompt, `human.json`, hidden tests, and a reference solution check.
4. **Run and write up:** 12 runs, `docs/research/`, README, CONTRIBUTING if commands change.

## Acceptance criteria
1. With a fake `claude`, a conversation that asks, builds wrong, then builds right reports 2 deliveries, the right number of stops, summed minutes, and the session's cost.
2. A fact is revealed only when asked about or when its test fails on a delivery.
3. The caps end a run and mark it "not reached".
4. v1 hidden tests fail on the untouched fixture and pass on a reference solution.
5. The results table shows, per run: deliveries, stops, facts asked before the first delivery, longest stretch without a stop, minutes, cost, reached or not.
6. Existing tasks give the same `--dry` results as before.
7. By hand: every matcher label in the 12 runs is read against its message, and the error count is published.
8. By hand: the write-up and README state what was gained, what was not, and the limits (one small task, scripted Human, 3 repeats).

## Cost
Rough guess: $10-20 of usage for the 12 runs, scaled from t2 (asdlc $1.50 per single-pass run). The harness saves after each run, so it can be stopped early.

## Progress
- [x] 1. Probe
- [x] 2. Conversation loop
- [x] 3. Tasks
- [x] 4. Run and write up

## Deviations
- **Cost is not summed** (criterion 1). Probe, v2.1.356: on `--resume`, `total_cost_usd` and `modelUsage` are totals for the whole session; `duration_ms` and `num_turns` are per call. So: last cost, summed minutes and turns.
- **Hidden tests run at every stop.** If all pass, the run is done, whatever the matcher called the message.
- **A "delivery" with no change under `src/` is treated as a request for approval,** so a finished plan can't leak facts.
- **A fact also counts as asked about when the arm states an assumption about it and waits for approval.** A real Human would correct it.
- **Hidden tests run from outside the arm's folder,** because the arm carries on working after they run.
- **The example date is 2030-12-31,** so it stays in the future.
- **Pilot 1 discarded (2026-12-23, both arms, about $3.90).** Two harness faults. (1) A notice about the machine's claude.ai connectors told the arms "This session is non-interactive"; asdlc cited it for not confirming its plan. Arms now start with `--strict-mcp-config`. (2) After a delivery the Human also repeated facts that already passed, which read as complaints; now it reports failures only. Facts, replies and hidden tests are unchanged.
- **The arms have no `AskUserQuestion` tool** in this mode, so they can only ask in plain text. A limit to publish.
- **"Code changed" now covers all app code, not just `src/`,** and is measured since the last counted delivery (review round 1).
