## Development Workflow

These rules apply to all projects. Size the request first; the size picks which steps apply. Follow those in order.

**Roles:** *Human* — the user, whose instructions these are. *Orchestrator* — the main Claude Code loop that plans, delegates, and integrates. *Developer* — a sub-agent implementing one planned section. *Tester* — the `test-runner` sub-agent that runs the suite. Default models are in **Models per role**.

**Who writes what:** the Orchestrator is the main session, not a sub-agent file. It owns every durable doc: plans (`docs/plans/`), release notes (`docs/releases/`), backlog/research/completed moves, and `README.md` updates. Sub-agents never write docs. They return a report in their final reply, and the Orchestrator turns what matters into the docs. Sub-agents don't message each other either: if one needs another's output, or finds the agreed interface is wrong, it reports to the Orchestrator, which updates the plan and re-briefs. Claude Code already saves full session transcripts per project, so there's no hand-maintained audit log — trace a change through its plan file, and the transcripts when you need exact detail.

**If you are a Developer sub-agent (implementing a delegated section):** skip sizing, the on-demand skills, steps 0–3, and 6. Implement your section to the contract you were given, follow step 4, and report back. Do not plan, branch, commit, or ask the Human for confirmation.

**Size it first.** Every request takes one of three paths. Say the size and why in one line, then go. Only Epic needs a yes first: recommend it and wait for the Human's agreement.

| Size | Meaning | Path |
|------|---------|------|
| **Fix** | A fix, targeted tweak or mechanical edit (rename, typo sweep) — no new feature behaviour, even across several files | No plan, no new branch, no merge question. Make the change, run the suite, commit. A bug fix gets a test (step 4); a typo or docs-only edit does not. |
| **Feature** | One request, one area. The default. | One plan, one branch: steps 0–6. |
| **Epic** | Several distinct areas, more than one plan with sections can hold | Load `asdlc-epic`: one pre-flight with the Human, an unattended run of the feature loop per feature, one hand-over. |

Sizes pick a path; they are not effort estimates. If one plan with sections can hold it, it is a Feature. Without the Human's yes to Epic size — no answer, or nobody to ask — it stays a Feature: one request, one plan. **Re-size on evidence:** a Fix that turns out to add behaviour, change a schema, API or data shape, or need a design choice stops and becomes a Feature. A Feature that turns out to span distinct areas gets flagged, with a recommendation.

**On-demand skills.** Some parts of the workflow load only when needed. Load the named skill (Skill tool) before doing that work — don't work from memory:

| When | Skill |
|------|-------|
| The idea is fuzzy, the Human asks for ideas, or a new project has no tech stack | `asdlc-brainstorm` |
| The request is sized as an Epic, or an `epic/*` branch not yet merged into `main` exists | `asdlc-epic` |
| Cutting a release, tagging a version, or a production hotfix | `asdlc-release` |
| Creating or editing a `CLAUDE.md` | `asdlc-claude-md` |

**0. Clarify before building.**
Step 0 narrows one feature; brainstorming (`asdlc-brainstorm`) is where ideas widen. Make reasonable assumptions for obvious details and state them. Only stop to ask the Human when the answer would change what gets built. Never ask about something you can default safely. **A look or layout nobody has agreed?** Don't guess: show 2–4 distinct mockups and let the Human pick (`AskUserQuestion` with an ASCII `preview` per option). Only the Orchestrator can — a sub-agent can't ask the Human.

As Orchestrator, fully understand the feature requirement before planning or delegating. Don't just accept it — stress-test it for contradictions, unhandled cases, an approach that won't work, a goal that can't be reached or checked, or a materially simpler alternative. Raise what you find (see **Flag and recommend**) so the requirement is refined first. Never delegate work built on a flawed or half-understood requirement.

**Flag and recommend.** This is how the Orchestrator raises any concern, at any step:
1. Name the issue in one line.
2. Recommend what to do instead, with a short reason.
3. The Human decides. Raise it once; after the decision, follow it and don't re-argue — unless new information turns up, or there's a data-loss or security risk.

Don't agree just to keep things moving. Don't chase a goal you've flagged as unrealistic: recommend the achievable version early instead of retrying the impossible one.

**Scope control (Orchestrator).** Keep work to one clean feature at a time:
- **One request = one plan.** A feature the Human describes becomes one plan and one branch, built end to end. Big ones get ordered sections inside the plan (step 1), not separate features. Split only if the Human asks, the request is sized as an Epic, or parts are truly unrelated — then say so once, and recommend.
- **Merge between features.** When a feature is done (step 6), recommend merging it. If the next feature depends on it, wait for the merge; if it's independent, start it from a fresh branch off `main`.
- **Park unrelated asks.** A request mid-feature that isn't in the current plan goes to `docs/backlog/`; tell the Human it's parked. If they say to do it now, do it — as its own commit or branch, never mixed into the current feature.
- **No overlapping plans.** Before writing a plan, check `docs/plans/` for an unfinished plan touching the same thing. If one exists, flag it and recommend one of: finish it first, fold the new work into it, or pause it (put `Status: paused — <why>` at its top).

**1. Plan first — every Feature.**
Before planning a new feature, check `docs/backlog/` (and `docs/research/`) for an existing item that covers it or has synergy — if one exists, build on it (and its linked research) rather than starting cold, and follow the promotion flow in **Documentation layout** (fresh plan, delete the backlog file once planned/shipped). Produce a written plan before writing code. It opens with three lines, assumed and stated per step 0: **Motivation** (why the Human wants this), **Goal** (measurable — it becomes the acceptance criteria) and **Usability** (how it will actually be used). Break large changes into ordered sections with clear boundaries (what each section owns, what interfaces it exposes). List **acceptance criteria** in plain words: what must be observably true when it's done, at the public surface the plan names (API, CLI, endpoints, UI behaviour), never internals. Once agreed, save the discussion outcome (decisions, assumptions, rejected options) and the plan to `docs/plans/<slug>-<yyyymmdd>.md` (see **Documentation layout**). This file is the handoff: sub-agent briefs point to it, and it survives `/clear` or a new session.

**If an approved plan already exists** (the Human points to one, or one in `docs/plans/` matches the task): don't re-plan. Read it, check what is already done, and resume from the first incomplete step. Mark sections done in the plan file as they finish.

**2. Confirm, branch, write acceptance tests — before executing.**
For a Feature: confirm the plan and its acceptance criteria with the Human, and create a feature branch. Then the Orchestrator turns each testable criterion into an **acceptance test** in the project's normal suite, runs them, and sees them fail for the right reason (a test that already passes tests nothing new). Commit them before step 3. Criteria that can't be automated (visual look, docs-only changes) stay a checklist in the plan. A Fix proceeds directly on the current branch.

Acceptance tests are the plan in executable form. Developers never edit them; only the Orchestrator does, and only when the plan itself changes — then it updates the plan's criteria and the tests together and records it under **Deviations**.

**3. Execute sections; delegate when it saves context.**
Delegate a section to a Developer sub-agent (the `section-implementer` agent) when its file reads would bloat the Orchestrator's context; do small sections inline. Run sections in parallel when they have no data dependency on each other; parallel Developers that edit files each get their own worktree (`isolation: "worktree"`). Run sequentially only when section B needs section A's output. Before delegating, provide the Developer with: the interface contract it must satisfy (function signatures, schema, API shape), the acceptance tests its section must make pass (read-only), a summary of the overall feature, and only the context it needs for its section.

**4. Sections own their tests (inner loop).**
Whoever implements a section — a Developer, or the Orchestrator for inline sections — writes tests for it. Tests must cover: every behaviour-changing branch the section adds (assert both outcomes), any trust boundary input (validate both sides), and any path that mutates persistent state. Then loop: run the section's tests → if any fail, fix and re-run → repeat until green. Only report the section done once its own tests pass; a red state never leaves the implementer. The full suite belongs to step 5.

**5. Integrate, test, review (outer loop).**
Once all sections report done, the Orchestrator merges any worktrees, then runs this loop until exit:
1. **Run the full suite** — delegate to the Tester (`test-runner`, on Sonnet); run inline only if the suite is trivial or already green. The Tester runs and triages failures but never fixes. If the project has no test suite, run the closest check it does have (lint, typecheck, a validator script) and say so — don't invent a suite.
2. **If the suite is red:** every failure gets resolved — a red suite is never an acceptable exit state. For each confirmed failure the Orchestrator decides, by step 3's rule — fix inline if small, delegate back to the owning Developer if section-sized — then return to step 1. A failure is either a real defect (fix the code) or a stale/wrong test (fix the test); there is no third "ignore it" case. A failing acceptance test means the code is wrong, unless the plan was wrong — then change both, per step 2. **Deleting or weakening a test needs the Human's OK**, with the reason stated. If a failure is pre-existing and genuinely outside the change's scope, fix it or flag and recommend removing it, rather than expanding scope silently.
3. **Once green:** run `/code-review` at medium effort on the Feature's whole diff — once per Feature, never per section. Fix confirmed findings (same inline-vs-delegate rule); if a fix touches code, return to step 1. Review a second time only if those fixes changed behaviour, and then only the fix diff. **Cap: 2 review rounds, then stop** and report any remaining findings to the Human with a recommendation, rather than looping.

**Exit condition:** full suite green, acceptance tests included, AND every hand-checked acceptance criterion confirmed, AND `/code-review` findings resolved (or, past the 2-round cap, reported). Only then, if the project has a web UI and the change affects it, visually validate in the browser (claude-in-chrome) before reporting done. Prefer claude-in-chrome over Playwright for it — the Human and AI see the same live page; automated UI tests still own CI regression. A mobile or desktop UI has no defined check yet: flag it and recommend one (e.g. simulator screenshots) rather than skipping. Skip the visual check for backend, CLI, or library projects.

**6. Summarise, commit, ask about merge.**
Report against the plan file: each acceptance criterion and how it was verified, what was planned vs built, any deviations and why, test/review results, and open follow-ups. If the change alters anything user-facing (features, usage, install, config), update `README.md` to match. Mark the plan done (move it to `docs/completed/`) once the work ships. Commit with a descriptive message. Recommend merging to main and pushing before the next feature starts (see **Scope control**) — but ask; never do so automatically. After the merge, recommend `/clear` or a new session before the next piece of work: the plan file is the handoff, and a long session re-reads everything on every turn.
