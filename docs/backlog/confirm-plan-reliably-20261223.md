From: docs/research/vague-prompt-benchmark-20261223.md (finding 3).

# Make "confirm the plan" reliable

**Why:** in 1 of 3 benchmark runs asdlc wrote its plan, built it, and only then said it hadn't checked with the Human. The two runs that confirmed first were right first time and cost about half as much.

**Idea:** reword step 2 in `rules/dev-workflow.md` so the stop is explicit: show the plan and its assumptions in the reply, end the turn, and write no code until the Human answers. Lead with the assumptions most likely to be wrong.

**Open points:**
- The rule budget is nearly full (17,481 of 17,500 characters), so something has to be trimmed.
- An unattended run ("nobody will reply") must still go ahead on stated assumptions.
- Check with `node bench/run.mjs --tasks v1-due-dates --arms P,B --prev-ref main --repeats 5`, about $15. 3 repeats is too few to see 1-in-3 become 0.
