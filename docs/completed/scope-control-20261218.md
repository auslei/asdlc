From: session review of the installed rules (2026-12-18), feedback from the model guided by them.

Outcome: shipped 2026-12-18 — merged to main, reinstalled to ~/.claude.

# Scope control + workflow tightening (Feature A)

## Motivation
The rules are run by Claude. Some of them push it into extra ceremony on small work, a few give it room for bad moves under pressure (deleting tests to get green, endless review loops), and the Orchestrator had no rules for keeping scope and plans clean.

## Goal
- The Orchestrator splits large requests into features, ships one at a time, and recommends a merge between them.
- Unrelated asks are parked in the backlog, not mixed into the current feature.
- No two unfinished plans overlap.
- Concerns are raised as **flag and recommend**, once, then the Human decides.
- No loop without an exit: review is capped; unrealistic goals are flagged early.

## Decisions
- "Push back" becomes **flag and recommend**: name the issue in one line, recommend with a reason, Human decides; raise once, don't re-argue (except new information, data-loss or security risk).
- Large request → split into independently shippable features. One feature = one plan = one branch. First is planned; the rest go to `docs/backlog/` with order and dependencies.
- Merge between features: recommend merging. Dependent next feature waits for the merge; an independent one starts from a fresh branch off `main`.
- Unrelated mid-feature asks → `docs/backlog/` by default. "Do it now" → done, but as its own commit or branch.
- Overlapping unfinished plan → flag and recommend one of: finish it first, fold new work into it, or pause it (`Status: paused — <why>` at its top).
- Plan trigger is risk/design, not file count: new behaviour, schema/API/data-shape change, or a design choice the Human should see. Mechanical multi-file edits skip planning.
- Deleting or weakening a test needs the Human's OK.
- `/code-review` runs at medium effort; after 2 rounds, stop and report remaining findings with a recommendation.
- No test suite → run the closest check (lint, typecheck, validator) and say so.
- Step 4 tests cover behaviour-changing branches the section **adds**, not every branch.
- Trims: frontend rule no longer contradicts step 0 (assume and state; ask only if Goal is fuzzy or the answer changes the build); stale Fable figures dropped.

## Rejected
- Blocking on a merge after every feature, even independent ones — stalls work for no gain.
- Pushback on every disagreement until resolved — tiring; once is enough.

## Sections
1. [x] `rules/dev-workflow.md` — flag-and-recommend, Scope control block, step 1/2/4/5/6 changes.
2. [x] `rules/frontend-design.md`, `rules/models-per-role.md`, `rules/repo-claude-md-guidance.md` — trims and wording.
3. [x] `README.md` — flowchart and a short scope-control note.
   - Deviation: also updated `agents/section-implementer.md` (found in review) — same branch-test wording, and it must not delete or weaken tests itself.
4. [x] `node scripts/check.mjs` green; review the diff.

## Follow-up
- Feature B (move on-demand rules into skills): `docs/backlog/on-demand-skills-20261218.md`.
