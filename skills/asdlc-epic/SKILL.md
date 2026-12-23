---
name: asdlc-epic
description: Run a change that spans several features unattended — one pre-flight with the Human, anchored acceptance tests, features built one after another on an epic branch, one hand-over. Load when a request is sized as an Epic, or an unmerged epic branch exists.
---

# Epic run

Part of the asdlc workflow. Use this when a request is sized as an **Epic**: several
distinct areas, more than one plan with sections can hold, agreed with the Human. It wraps
the feature loop (steps 0–6 of the development workflow rule). Everything in that rule
still applies unless this file says otherwise.

The trade: the Human settles everything in one sitting, leaves, and comes back to one
report. Keep an Epic small — about 3 to 5 features. Bigger is two Epics.

## 1. Pre-flight (with the Human, one sitting)

Everything that needs the Human happens here, so the run never waits for them.

1. **Step 0 for every feature.** Stress-test each one. Ask every question whose answer
   would change the build. Make the UI picks (mockups, as step 0 says) and choose the stack
   (`asdlc-brainstorm`) now if either applies.
2. **Write the epic file** (section 2). The Human approves it once.
3. **Permissions check.** List the commands the run will need (test runner, build, git)
   and confirm they are allowed. A run that hits a permission prompt sits there until the
   Human is back.
4. **Branch.** Create `epic/<slug>` off `main` and commit the epic file there.
5. **Anchor.** Write the anchored criteria as acceptance tests, see them fail for the
   right reason, and commit them on the epic branch before any code.

## 2. The epic file

One file: `docs/plans/<slug>-epic-<yyyymmdd>.md`. First line names its origin (`From:` a
brainstorm doc or backlog items). There is no plan file per feature — this file is the
plan of record for all of them. It holds:

- **Goal**, and **scope**: what is in, what is out.
- **Features, in order** — one row each: name, what it owns, what it depends on, and a
  **status** (`todo`, `in progress`, `done`, `parked → <backlog file>`). A feature that
  needs ordered sections lists them under its row.
- **Acceptance criteria per feature** — plain words, at the public surface, as in step 1.
- **Shared shapes** — any data shape or interface that more than one feature touches.
- **Anchors** — which criteria are anchored, the test files that hold them, every
  feature each one needs, and which are still pending.
- **Decision log** — every choice made during the run without the Human, one line each.
- **Decisions, assumptions, rejected options** from the pre-flight.

Keep features independent where you can. If a feature comes from a backlog item, name that
file in its row and delete it once the feature is `done`.

**Anchors** are the criteria fixed as tests before the run: the end-to-end outcomes and
the shared shapes. Not every criterion — a test written against a shape nobody has
designed yet anchors nothing.

## 3. The run (no Human)

Take the first feature that is `todo` or `in progress` and whose dependencies are `done`.
For each:

1. Mark it `in progress` in the epic file and commit that on the epic branch. Then create `feature/<slug>-<feature>` from the epic branch.
2. Turn its remaining criteria into acceptance tests, see them fail, commit them (step 2,
   minus the Human's confirmation — the epic file covered it).
3. **Always delegate the build** to a Developer sub-agent (step 3), one per feature or
   per section. Brief it with the epic file, the feature's row and criteria, the shared
   shapes, and its acceptance tests. Keep the epic file and the reports in your own
   context, not the code reading.
4. Run step 5 as usual: full suite, code review, the 2-round cap. Two things differ.
   Findings left at the cap park the feature (section 4) — "reported" is not an exit
   here. And anything only the Human can check (the visual browser check, a hand-checked
   criterion) waits for the hand-over: list it in the epic file as unverified.
5. When the suite is green and every review finding is resolved: take the anchors this
   feature completes off the pending list and run them. If one fails, the feature is not
   finished — fix it or park it. Once they pass: on the feature branch, mark the feature `done` and commit. Then merge the feature branch into the epic branch and go straight to the
   next feature. No report and no merge question here.

Rules for the whole run:

- **Pending anchors.** An anchor stays pending until every feature it needs is `done`;
  until then it fails by design. So an anchor that needs a parked feature stays pending
  to the hand-over. During the run, "suite green" means everything passes except the
  pending anchors the epic file lists.
- **The run never edits an anchor.** If one looks wrong, park the feature.
- **Decide and log.** A design detail, a name, a safe default: decide it, add a line to
  the decision log, keep going. Unrelated ideas go to `docs/backlog/`.
- **Branch only.** No pushes, no deploys, no changes to a real database or any other
  system outside the working tree.
- The epic branch is never merged into `main` by the run.

## 4. Park, don't stall

Park a feature when it can't finish: an approved criterion cannot be met or would have to
change; the review cap is hit with findings left; finishing would mean a test deleted or
weakened; or the requirement turns out to be flawed.

- Leave its branch unmerged, with the work committed on it.
- Write `docs/backlog/<slug>-<feature>-<yyyymmdd>.md` on the epic branch. First line:
  `From:` the epic file. It holds why it stopped, the branch name, what is done, and your
  recommendation.
- Mark the feature `parked → <that file>`, copy the decision-log lines made on its
  branch into the epic file, and commit — all on the epic branch.
- Carry on with the features that don't depend on it. Features that depend on it are parked
  too, each with a one-line backlog file pointing at the first.

**Hard stop** — end the run and report — only when there is a data-loss or security risk,
or a failing anchor that every remaining feature depends on.

## 5. One hand-over

When no feature is left to build, stop and prepare one hand-over:

1. If `main` has moved, merge it into the epic branch and run the suite.
2. For a web UI, do the visual check in the browser now.
3. Update `README.md` if anything user-facing changed.
4. Report: each feature's criteria and how each was verified, with anything still
   unverified marked for the Human to check; parked features and their backlog files; the
   decision log; open findings.

Then the Human decides:

- **A parked feature:** unblock it now, or leave it in the backlog. To unblock: merge
  the epic branch into its feature branch first, keeping the epic branch's copy of the
  epic file; then set it back to `in progress`, delete its backlog file, and build it.
  Leaving it means every pending anchor that needs it comes off the epic branch. That
  removes tests, so do it only on the Human's word.
- **A `done` feature they reject:** set it back to `in progress` and fix it before any
  merge.

When they are satisfied, move the epic file to `docs/completed/` with a one-line outcome
("4 of 5 shipped; export parked → backlog"), commit, and ask whether to merge
`epic/<slug>` into `main`. Once the Human confirms it is merged, delete the epic branch
and its feature branches — force-delete if it was squash-merged — so no later session
mistakes it for an Epic in progress.

## Resuming

The epic file is the state, and it lives on the epic branch. In a new session, or after
`/clear`: look for an `epic/*` branch not yet merged into `main` (if there are several,
ask which one), and read the epic file on it. If that file is no longer in `docs/plans/`,
the Epic is built and only the merge is open: ask the Human about merging, then delete the
branch as section 5 says. Otherwise switch to the branch and resume from the first feature
that isn't `done` or parked. If it is `in progress`, look at its
`feature/<slug>-<feature>` branch, in this order: if the epic file there says `done`, just
merge it and move on; if the branch has unmerged work, continue on it; if there is no
branch, create it.

<!-- asdlc by Anthony Sun (anthonysun.ai) · MIT · https://github.com/auslei/asdlc -->
