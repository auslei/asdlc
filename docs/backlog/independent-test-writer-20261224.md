From: a question about what the test agent is told. Asked for by the Human 2026-12-24.

# Have a separate agent write the acceptance tests

**Why:** the main session writes the plan and the acceptance tests, and sometimes the code too. If it misreads a criterion, the tests can repeat the mistake and still pass.

**Idea:** after the Human approves the plan, a fresh agent writes the acceptance tests before any code exists. It gets the acceptance criteria, the public surface the plan names (commands, endpoints, screens) and the project's test conventions. It does not get the implementation approach. The main session checks the tests against the criteria, sees them fail for the right reason, and commits them.

**Limits:**
- It can't catch a criterion that is itself wrong; only the Human's check of the plan can.
- It costs one more agent run per Feature.

**Before building:**
- Wait for the current trial of the workflow to end, around 2027-01-06.
- Benchmark it: same task and prompt, tests written by the main session against tests written by a separate agent. Count the planted mistakes each set catches, plus time and cost.
- Keep it only if it catches mistakes the current way misses.

**Open points:**
- Every Feature, or only high-impact ones (see `faster-feature-20261223.md`)?
- A new agent, or a second mode of an existing one?
- Benchmark isolation: the hidden tests sit in a folder an agent could technically open. Block that access first.
