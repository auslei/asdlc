From: session discussion (2026-12-18) — Human chose the "two levels" structure over a bigger step 0.

Outcome: shipped 2026-12-18 — merged to main, reinstalled to ~/.claude; verified by benchmark run 2.

# Project level: brainstorm and stack choice above the feature loop

## Motivation
The workflow is per feature. Nothing covers what comes before the first feature: shaping a fuzzy idea into features, and choosing a tech stack for a new project.

## Goal
- A **project level** sits above the feature loop. Each part runs only when needed.
- **Brainstorm** — optional, usable any time; widens ("what could we build?") and fills the backlog. Step 0 still narrows one feature.
- **Stack choice** — once per project, only when no stack is chosen; research, then the Human picks.
- Then features flow through the existing loop one at a time.

## Usability
The Human says "let's brainstorm" or brings a fuzzy idea → brainstorm. Starts a new project with no stack → stack research before the first plan. Brings a clear feature on an existing project → straight to step 0, nothing new happens.

## Decisions
- Brainstorm output: `docs/research/<slug>-brainstorm-<date>.md` (the discussion outcome) + one `docs/backlog/` item per agreed feature, in order, with a one-line why. Weak ideas get flag-and-recommend, not silent acceptance.
- Stack research: start from what the Human already uses (ask if unknown); apply the simplicity ladder to the stack; check current versions, pricing and limits in docs, not memory; depth scales with the project.
- Stack output: `docs/research/<slug>-stack-<date>.md` with 2–3 options and a recommendation; the Human picks by selection, recommended first. Then the stack's build/test/run commands go in the project `CLAUDE.md`.
- Existing stack → use it; never reopen it unless the Human asks.
- Guard (added after the Human asked about speed): a clear request skips brainstorming, so the project level costs nothing on ordinary feature work.
- Lives in `dev-workflow` for now; a skill candidate later (backlog: on-demand skills).

## Rejected
- One loop with a bigger step 0 — would re-check brainstorm and stack inside every feature.
- Brainstorming as part of step 0 — step 0 narrows one feature; brainstorming widens across many.

## Acceptance criteria (rules text; checked by hand + repo checks)
- [x] dev-workflow has a project-level section before step 0: brainstorm (optional, any time) → stack (only if none chosen) → backlog → feature loop.
- [x] Brainstorm output: a research doc + one backlog item per agreed feature.
- [x] Stack research starts from the Human's known stacks, checks current docs, and ends with the Human picking from 2–3 options, recommended first.
- [x] Confirmed stack commands go into the project `CLAUDE.md`.
- [x] Existing projects with a stack skip stack research.
- [x] docs-layout lists brainstorm and stack docs under `docs/research/`.
- [x] README shows the two levels; README + CONTRIBUTING swept for anything else touched.

## Sections
1. [x] `rules/dev-workflow.md` — project-level section; step 0 points to it.
2. [x] `rules/docs-layout.md` — research row.
3. [x] README sweep: two-level diagram, scope note, docs table. CONTRIBUTING sweep.
4. [x] Repo checks; acceptance criteria checked by hand.
   - Addition (Human's request): README "Using it" section — what to say, what happens, where it stops to ask.

## Verification (step 5)
Benchmarked before merge (results: docs/research/benchmark-pilot-20261218.md, "Run 2"): new task t4 — asdlc 6/6 process checks vs plain 0/6; t2 rerun showed no slowdown (3.2 vs 3.4 min) and no project-level docs. Harness gained per-task fixtures and t4's process checks.
