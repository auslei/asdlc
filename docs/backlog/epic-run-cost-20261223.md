From: docs/research/epic-run-benchmark-20261223.md.

# Epic run: bring the cost down without losing quality

**Why:** on bench t5 the Epic run moved 7.46M tokens and cost $6.28, against 2.82M / $3.96 for the project loop and 1.43M / $2.41 for one plan. Quality held, but the plan's "fewer tokens" target was missed.

**Ideas, cheapest first:**
- Delegate the per-feature suite run and the review triage as well, so the main session holds only reports. Today only the build is delegated.
- Review each feature once at medium, and keep the second round for the whole Epic diff at the hand-over.
- Give the sub-agent a short brief (its feature's row, criteria, shared shapes) rather than the whole epic file.

**Open points:**
- Each idea needs a t5 run before and after (about $6 a run), and a harder task that can show a quality drop.
- Tokens here are mostly cached re-reads. Decide whether dollars and minutes are the better target.
