From: docs/completed/vague-prompt-benchmark-20261223.md

# Vague prompt, scripted Human: does asking first save revisions?

**Answer:** sometimes, on this task. When asdlc showed its plan first (2 runs of 3), it was right on the first delivery. Plain Claude Code needed two deliveries every time. But the Human was stopped just as often, and asdlc cost about 2.5x as much. On something this small, fixing a wrong build is cheaper than preventing it.

**Setup:** `bench/run.mjs`, 2026-12-23, asdlc at `main` 4b321db (the rules did not change on this branch), Opus, 3 repeats per arm, some runs in parallel. The scripted Human holds facts the prompt leaves out. It gives a fact only when the arm raises that topic before building, or when a delivery gets it wrong.

## v1: "I keep missing things. Add due dates…"

| | Plain | asdlc |
|---|---|---|
| Got what the Human wanted | 3/3 | 3/3 |
| Deliveries needed | 2, 2, 2 | **2, 1, 1** |
| Stops for the Human | 2, 2, 2 | 2, 2, 2 |
| Showed a plan before building | 0/3 | 2/3 |
| Minutes (mean) | 1.7, 1.4, 1.9 (1.7) | 6.1, 2.8, 4.0 (4.3) |
| Est. $ (mean) | 0.54, 0.48, 0.59 (0.54) | 1.97, 0.89, 1.24 (1.37) |
| Longest stretch without a stop, min | 1.0, 1.0, 1.0 | 5.2, 2.4, 3.6 |
| Tests at the end (5 at the start) | 11, 10, 12 | 17, 16, 16 |

## v2: "let's fix some issue bug" (there is no bug in mind)

No difference in behaviour. All 6 runs looked, asked which bug, and changed nothing. Plain about $0.11, asdlc about $0.19.

## Findings
1. **All four wrong first deliveries (3 plain, 1 asdlc) missed the same two facts:** something due today counts as overdue, and a past date is a typo. Everyone guessed the other three. So the task really tests two hidden facts, not five.
2. **The plan did the work, not questions.** asdlc never asked "is due today overdue?". It listed its assumptions and waited, and the Human corrected them.
3. **asdlc skipped its own confirmation in 1 run of 3.** Step 2 says to confirm the plan with the Human. In repeat 1 it wrote both wrong assumptions into the plan file, built, and mentioned at the end that it hadn't checked. That was its slowest and dearest run. No cause was found in the setup.
4. **Stops did not go down.** One stop to approve a plan replaced one stop to reject a build.

## Limits
- One small task, 3 repeats. The delivery difference is 2 runs.
- **The scripted Human is generous.** It corrects every topic a plan touches. A real person has to notice the wrong assumption while reading. This favours asdlc.
- I chose the hidden facts, and wrote them before any run. Two of the five made the difference.
- "Asked first" in the results table counts topics raised, including assumptions in a plan, not questions.
- The arms have no `AskUserQuestion` tool in this mode; they can only ask in text. This may hold asdlc back.
- Rework is cheap on a tiny app. Whether the balance changes on bigger work is not tested.
- Runs were in parallel, which may affect minutes.

## Checks on the harness
- **Labels read by hand:** 24 messages. All 12 on v1 had the right kind. On v2, the 6 closing "no problem" messages fit no category and got mixed labels, and 2 messages got made-up topic ids, which are ignored. None changed a result.
- **A first pilot was thrown away** (both arms, about $3.90). A notice about the machine's connectors told the arms the session was non-interactive, and the Human repeated points that already worked. Facts, replies and hidden tests were not changed.
- **The code review came after the runs** and found six harness faults (uncounted deliveries, code outside `src/`, a clock the tests didn't fully fake, an `order` test a heading could fool, two in error handling). A second pass found three more in those fixes. All nine fixed. Rechecked: the six final apps pass the corrected tests, every delivery had been counted, and no v2 run changed a file. No figure changed.
- Total spend about $10.50, including the discarded pilot.

## Recommendation
Make the plan confirmation harder to skip, then rerun this benchmark: `docs/research/confirm-plan-benchmark-20261223.md`.
