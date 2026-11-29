## Models per role

Use model aliases (**Opus / Sonnet / Fable**) — they resolve to the current version; don't pin point-releases here.
- **Orchestrator + Developer → Opus** (the default main-loop model). Keep the main loop on one model and delegate rather than switch mid-session — switching invalidates the prompt cache.
- **Tester → Sonnet.** The `test-runner` sub-agent is pinned to Sonnet (`model: sonnet`) and runs the full suite at step 5. Developers still write their section's own tests (step 4) on the implementing model (Opus).
- **Fable → manual escalation only.** Don't default to it: it draws the same shared weekly limit at ~2× the rate and has rough edges (minutes-long turns, less-prescriptive prompting, 30-day-retention requirement). Reach for it deliberately (`/model`) only for a genuinely hard, stuck planning problem — a rare, deliberate exception to "keep the main loop on one model" (accept the one-time cache rebuild), then switch back to Opus once past it.
