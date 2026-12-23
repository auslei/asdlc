From: docs/research/confirm-plan-benchmark-20261223.md ("Where the time goes"). Asked for by the Human 2026-12-23.

# Make a small Feature faster

**Why:** a small Feature takes about 2.8 min with asdlc; plain Claude Code took 1.7 min on the same task in an earlier batch. Code review is about 56 s of it, most of the difference.

**Ideas, in order:**
1. Low-effort review for small, single-area changes; medium for the rest. Don't drop it: in the t2 run on 2026-12-23 it found two real problems.
2. One-section Features: write acceptance and section tests in one go.
3. Do README and plan updates while the review runs.

**Open points:**
- What counts as small? It needs a plain, checkable line.
- Risk: a lighter review misses bugs. Test low against medium on a diff with known bugs before keeping it.
- Check speed with about 3 same-day runs each of old and new rules, in parallel.
- Options 1, 2 and 7 in `docs/research/cost-determinism-survey-20261223.md` cover related ground.
