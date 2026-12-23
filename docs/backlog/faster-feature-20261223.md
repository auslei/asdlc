From: docs/research/confirm-plan-benchmark-20261223.md ("Where the time goes"). Asked for by the Human 2026-12-23.

# Make a small Feature faster

**Why:** a small Feature takes about 2.8 min with asdlc; plain Claude Code took 1.7 min on the same task in an earlier batch. Code review is about 56 s of it, most of the difference.

**Ideas, in order:**
1. Low-effort review for low-impact changes (rule below); medium for the rest. Don't drop it: in the t2 run on 2026-12-23 it found two real problems.
2. One-section Features: write acceptance and section tests in one go.
3. Do README and plan updates while the review runs.

**Measured since:** a review adds about $0.31 and 0.7 min to plain Claude Code on this task; the rest of asdlc adds about $0.11 and 0.2 min (`docs/research/fair-review-benchmark-20261223.md`). So the review is where savings are.

**Rule discussed with the Human (not yet approved as a plan):** impact, not size, decides the review. Thorough (today's medium) if the change is shared by two or more features, is customer-facing and core, or can do lasting damage (saved data, security, money), or if unsure. Light otherwise. Complexity decides the tests: list every case if possible; if not, core behaviour first, then edges.

**Open points:**
- Risk: a lighter review misses bugs. Test low against medium on a diff with known bugs before keeping it.
- Check speed with about 3 same-day runs each of old and new rules, in parallel.
- Options 1, 2 and 7 in `docs/research/cost-determinism-survey-20261223.md` cover related ground.

## Parked by the Human, 2026-12-23
A plan was drafted but not approved; nothing was built or run. Start from this:
- **Scope:** idea 1 (light review by impact) and idea 2 (tests in one go, still before the code and seen failing). Drop idea 3: review fixes can make docs written during the review wrong.
- **The current benchmark can't show idea 1.** `v1-due-dates` and `t2-feature` change saved data, so the rule gives them the thorough review. Add a task that only reads data, such as searching todos.
- **Test the light review first:** three small changes with planted bugs, three reviews at each level. If light misses a serious bug that thorough finds, ship only idea 2.
- **Then speed, same day:** search task at least 20% faster on average than with today's rules (5 runs each); `v1-due-dates` no slower and still right on the first try (3 runs each).
- **Estimated spend:** about $20 ($5 bug test, $15 speed test).
- **Rule size:** 17,452 of 17,500 characters used, so wording must be trimmed elsewhere.
