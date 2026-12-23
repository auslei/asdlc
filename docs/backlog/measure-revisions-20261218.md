From: docs/research/benchmark-pilot-20261218.md (README claims "fewer revisions" as the design reason; not yet measured)

# Benchmark: measure revision rounds

**Why:** the pitch says asdlc's up-front questions and acceptance criteria lead to fewer revisions. The current harness runs one unattended prompt, so it can't show that.

**Idea:** a multi-turn task with a scripted "Human":
- The Human holds a hidden real requirement (e.g. a detail the first prompt leaves out).
- Each arm runs; the script answers questions truthfully from the hidden requirement, and after each delivery checks it against hidden tests, replying with the failures as feedback ("that's not what I meant: …").
- Measure: rounds until hidden tests pass, total turns/time across rounds, and how many questions were asked before the first build.

**Open points:**
- Scripted answers via a second `claude -p` with the hidden requirement, or fixed canned replies? Canned is cheaper and repeatable.
- Pairs with the "one harder task" follow-up — the same task could serve both.

**Added 2026-12-23 (session discussion, during the Epic work):**
- **Why this is the missing half of the comparison.** Today's tasks hand every arm an exact spec (t2, t5). That removes the advantage being claimed: asdlc makes the Human say what they want first, the way a company puts a business analyst before the build. Plain Claude Code looks cheap per run because the spec was free.
- **Start from a vague prompt.** Give each arm the one-line version a vibe coder would type. The scripted Human holds the full requirement and only reveals what it is asked, or what a failed delivery forces out.
- **Also count interruptions.** Per arm: number of stops for the Human, and the longest stretch of work without one. This is the measure for the Epic run (`docs/research/epic-run-benchmark-20261223.md`), whose gain is attention, not tokens.
- **Report the total, not the first run:** rounds, stops, minutes and cost until the hidden tests pass.

