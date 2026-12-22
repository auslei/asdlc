---
name: asdlc-project
description: Run a multi-feature project end to end — roadmap, milestones, features looped without stopping, hand-over at each milestone. Load when a request is sized as a Project, or to resume a roadmap.
---

# Project loop

Part of the asdlc workflow. Use this when a request is sized as a **Project**: several
distinct areas that could each ship alone, agreed with the Human. It wraps the feature
loop (steps 0–6 of the development workflow rule) in an outer loop. Everything in that
rule still applies unless this file says otherwise.

The trade: the Human approves once and checks in at milestones, instead of twice per
feature.

## 1. Write the roadmap

One file: `docs/plans/<slug>-roadmap-<yyyymmdd>.md`. First line names its origin (`From:`
a brainstorm doc or backlog items). It holds:

- **Goal** — what the whole project is for, in a few lines.
- **Features, in order** — one row each: name, what it owns, what it depends on, and a
  **status** (`todo`, `in progress`, `done`, `blocked — <why>`).
- **Acceptance criteria per feature** — plain words, at the public surface, as in step 1.
- **Milestones** — groups of features after which something works and the Human can check
  it. A small project has one milestone.
- **Decisions, assumptions, rejected options.**

Keep features independent where you can. If a feature comes from a backlog item, name
that file in its row. Leave the backlog file in place until the feature's plan is written,
then delete it (the usual promotion flow).

The roadmap is the plan of record for its features. It does not count as an "overlapping
plan" for them.

## 2. One approval, up front

The Human approves the roadmap once: its features, order, acceptance criteria and
milestones. After that, per-feature plans are **not** re-approved.

Then create the project branch `project/<slug>` off `main` and commit the roadmap there.

## 3. Loop over the features

Take the first feature that is `todo` or `in progress` and whose dependencies are `done`.
Never pick up a `blocked` feature on your own — see section 4. For each:

1. Mark it `in progress` in the roadmap.
2. Create `feature/<slug>-<feature>` from the project branch. Don't nest it under
   `project/<slug>/` — git can't hold a branch inside another branch's name.
3. Write its plan just in time: `docs/plans/<slug>-<feature>-<yyyymmdd>.md` (one file per
   feature, named like its branch), first line
   `From:` the roadmap. Copy the approved criteria; add sections and decisions. Don't stop
   for confirmation.
4. Run steps 2–5, minus the two things already done: the Human's confirmation (the
   roadmap covered it) and the branch. So: acceptance tests first and failing, build by
   section, full suite, code review. Skip the visual browser check here — it happens at
   the milestone.
5. When step 5's exit condition holds: commit, move the plan to `docs/completed/`, merge
   the feature branch into the project branch, mark the feature `done`, and go straight to
   the next feature. Don't ask about this merge.

Merges into the project branch are automatic. Merging to `main` is the Human's call at a
milestone: the project branch is never merged into `main` automatically.

Start each feature from the roadmap and its plan, not from memory of earlier features.
Delegate as step 3 describes, so one feature's reading doesn't crowd out the next.

## 4. Stop and report — don't push on

Stop the loop, mark the feature `blocked — <why>`, and flag and recommend, when:

- an approved acceptance criterion cannot be met, or would have to change;
- the review cap is hit (2 rounds) with findings left;
- the requirement turns out to be flawed, or an earlier feature broke a later one's
  assumption;
- finishing would mean deleting or weakening a test;
- there is a data-loss or security risk.

A `blocked` feature stays blocked until the Human decides. Record their decision in the
roadmap, set the feature back to `in progress`, and carry on. Features that don't depend
on it are not started meanwhile unless the Human says so.

Anything else — a design detail, a naming choice, a safe default — decide it, record it in
the plan, and keep going. Unrelated ideas found on the way go to `docs/backlog/`.

## 5. Hand over at each milestone

When every feature in a milestone is `done`, stop and report:

- each feature's acceptance criteria and how each was verified;
- deviations from the roadmap, and why;
- open findings and follow-ups;
- for a web UI, the visual check in the browser, done now.

Update `README.md` if anything user-facing changed. At the **last** milestone, also move
the roadmap to `docs/completed/` with a one-line outcome and commit that on the project
branch, so the merge carries it and `main` is never left with a finished roadmap in
`docs/plans/`.

Then ask whether to merge the project branch into `main`. After the Human's answer, carry
on with the next milestone from the same project branch.

## Resuming

The roadmap is the state. In a new session, or after `/clear`, read it and resume from the
first feature that isn't `done`. A feature left `in progress` has a plan in `docs/plans/`
— pick that up at its first unfinished section. If that feature is `blocked`, don't build:
report the block again, with your recommendation, and wait for the Human's decision.

<!-- asdlc by Anthony Sun (anthonysun.ai) · MIT · https://github.com/auslei/asdlc -->
