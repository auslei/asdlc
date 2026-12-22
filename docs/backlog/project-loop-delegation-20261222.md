From: docs/research/project-loop-pilot-20261222.md (finding 4).

# Project loop: delegate each feature to keep context small

**Why:** in the pilot the project loop carried about twice the tokens of the single-plan run. It spawned no sub-agents, so one session held the roadmap and every feature. The skill says each feature "can start from a fresh context", but nothing makes that happen.

**Idea:** in `asdlc-project`, have the Orchestrator hand each feature (plan, acceptance tests, build) to a sub-agent and keep only the roadmap and the feature's report. Or tell it to start a fresh session per feature and resume from the roadmap.

**Open points:**
- Sub-agents can't ask the Human, so a stop condition must come back as a report. That already fits the loop.
- The Orchestrator owns docs and acceptance tests today; a per-feature sub-agent would need to write the feature's plan. Decide who owns what.
- Measure with `bench` t5: tokens, cost and hidden tests, before and after.
