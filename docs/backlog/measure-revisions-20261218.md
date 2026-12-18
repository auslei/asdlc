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
