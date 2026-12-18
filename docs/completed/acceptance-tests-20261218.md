From: session discussion (2026-12-18), after the benchmark pilot (docs/research/benchmark-pilot-20261218.md) — its hidden tests, written before any code, judged both arms fairly.

Outcome: shipped 2026-12-18 — merged to main, reinstalled to ~/.claude.

# Plan-time acceptance tests

## Motivation
Tests today are written during implementation by whoever builds the section. They tend to check what was built, not what was planned, so nothing catches drift from the plan.

## Goal
- Every planned change has acceptance criteria, confirmed with the plan.
- They become acceptance tests before building starts, and fail first.
- Developers can't edit them; any change to them goes through the Orchestrator together with the plan, recorded as a deviation.
- Step 5 requires them to pass.

## Decisions
- **Step 1:** the plan gains an **Acceptance criteria** list in plain words, observable at the public surface named in the plan (API, CLI, endpoints, UI behaviour). The Human confirms them with the plan at step 2.
- **Step 2 (after branching):** the Orchestrator writes one acceptance test per testable criterion, in the project's normal test suite, and runs them to see them fail for the right reason. Committed before step 3.
- Acceptance tests test the contract only — never internals — so they don't dictate how it's built.
- **Step 3/4:** Developers get the acceptance tests as part of their brief, read-only. One that looks wrong is reported, not edited.
- **Step 5:** acceptance tests are part of the full suite, so they must pass. If the plan changes mid-way, the Orchestrator updates the plan's criteria and the tests together, recorded under Deviations.
- **Untestable criteria** (visual look, docs-only repos) stay a checklist, checked by hand at step 5 (UI via the browser check).
- **Scope:** only planned changes. Fixes and small tweaks skip it, as they skip planning.
- Tester: classifies a failing acceptance test like any other failure; no special rules needed beyond "never fix tests".

## Rejected
- Developers writing acceptance tests — the builder grading their own work is the problem being solved.
- Human reviewing test code — the Human confirms criteria in plain words; the code is the Orchestrator's job.

## Acceptance criteria (this change is rules text; checked by hand + `scripts/check.mjs`)
- [x] dev-workflow step 1 requires an Acceptance criteria list in the plan.
- [x] A step between branching and building has the Orchestrator write the acceptance tests and see them fail.
- [x] Developers may not edit acceptance tests (in dev-workflow and section-implementer).
- [x] Step 5 exit requires acceptance tests to pass; plan changes update criteria + tests together as a deviation.
- [x] Untestable criteria are checked by hand at step 5.
- [x] README flowchart shows the new step.

## Sections
1. [x] `rules/dev-workflow.md` — steps 1, 2, 3, 5.
2. [x] `agents/section-implementer.md` — acceptance tests read-only.
3. [x] `README.md` — flowchart + docs table mention.
4. [x] `check.mjs`, tests, reinstall check.
   - Deviation: also linked frontend-design's Goal to acceptance criteria, so the two don't read as separate ideas.
