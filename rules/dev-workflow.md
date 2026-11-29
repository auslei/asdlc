## Development Workflow

These rules apply to all projects. Follow them in order — do not skip steps.

**Roles:** *Human* — the user, whose instructions these are. *Orchestrator* — the main Claude Code loop that plans, delegates, and integrates. *Developer* — a sub-agent implementing one planned section. *Tester* — the `test-runner` sub-agent that runs the suite. Default models are in **Models per role**.

**Who writes what:** the Orchestrator is the main session, not a sub-agent file. It owns every durable doc: plans (`docs/plans/`), release notes (`docs/releases/`), backlog/research/completed moves, and `README.md` updates. Sub-agents never write docs. They return a report in their final reply, and the Orchestrator turns what matters into the docs.

**Audit log:** every plan file ends with a `## Log` section. When a sub-agent reports back, the Orchestrator adds a dated entry with the role and section, then the report's decisions, assumptions, tests, blockers, and deviations as short bullets. It also logs its own key decisions: plan changes, which fixes it chose in step 5, and any review findings it skipped and why. The log moves with the plan to `docs/completed/`, so each change keeps one record. Sub-agents don't message each other. If one needs another's output, or finds the agreed interface is wrong, it reports to the Orchestrator, which updates the plan and re-briefs. Claude Code already saves full session records; the log is the short, readable summary.

**If you are a Developer sub-agent (implementing a delegated section):** skip steps 0–3 and 6. Implement your section to the contract you were given, follow step 4, and report back. Do not plan, branch, commit, or ask the Human for confirmation.

**0. Clarify before building.**
Make reasonable assumptions for obvious details and state them. Only stop to ask the Human when the answer would change what gets built. Never ask about something you can default safely.

As Orchestrator, fully understand the feature requirement before planning or delegating. Don't just accept it — stress-test it: if the request has logical, technical, or design flaws (contradictions, unhandled cases, an approach that won't work, a materially simpler alternative), push back and surface them to the Human so the requirement can be refined together first. Never delegate work built on a flawed or half-understood requirement.

**1. Plan first — for non-trivial changes.**
Before planning a new feature, check `docs/backlog/` (and `docs/research/`) for an existing item that covers it or has synergy — if one exists, build on it (and its linked research) rather than starting cold, and follow the promotion flow in **Documentation layout** (fresh plan, delete the backlog file once planned/shipped). If a change touches 2+ files or introduces new behaviour, produce a written plan before writing code. Break large changes into ordered sections with clear boundaries (what each section owns, what interfaces it exposes). Once agreed, save the discussion outcome (decisions, assumptions, rejected options) and the plan to `docs/plans/<slug>-<yyyymmdd>.md` (see **Documentation layout**). This file is the handoff: sub-agent briefs point to it, and it survives `/clear` or a new session. Single-file fixes and targeted tweaks can proceed directly.

**If an approved plan already exists** (the Human points to one, or one in `docs/plans/` matches the task): don't re-plan. Read it, check what is already done, and resume from the first incomplete step. Mark sections done in the plan file as they finish.

**2. Confirm + branch before executing.**
For any change that needed a plan in step 1: confirm the plan with the Human and create a feature branch. Single-file fixes can proceed directly on the current branch.

**3. Execute sections; delegate when it saves context.**
Delegate a section to a Developer sub-agent (the `section-implementer` agent) when its file reads would bloat the Orchestrator's context; do small sections inline. Run sections in parallel when they have no data dependency on each other; parallel Developers that edit files each get their own worktree (`isolation: "worktree"`). Run sequentially only when section B needs section A's output. Before delegating, provide the Developer with: the interface contract it must satisfy (function signatures, schema, API shape), a summary of the overall feature, and only the context it needs for its section.

**4. Sections own their tests (inner loop).**
Whoever implements a section — a Developer, or the Orchestrator for inline sections — writes tests for it. Tests must cover: any two-outcome branch (assert both), any trust boundary input (validate both sides), and any path that mutates persistent state. Then loop: run the section's tests → if any fail, fix and re-run → repeat until green. Only report the section done once its own tests pass; a red state never leaves the implementer. The full suite belongs to step 5.

**5. Integrate, test, review (outer loop).**
Once all sections report done, the Orchestrator merges any worktrees, then runs this loop until exit:
1. **Run the full suite** — delegate to the Tester (`test-runner`, on Sonnet); run inline only if the suite is trivial or already green. The Tester runs and triages failures but never fixes.
2. **If the suite is red:** every failure gets resolved — a red suite is never an acceptable exit state. For each confirmed failure the Orchestrator decides, by step 3's rule — fix inline if small, delegate back to the owning Developer if section-sized — then return to step 1. A failure is either a real defect (fix the code) or a stale/wrong test (fix or delete the test); there is no third "ignore it" case. If a failure is pre-existing and genuinely outside the change's scope, still fix or remove the test, and flag it to the Human rather than expanding scope silently.
3. **Once green:** run `/code-review` on the diff. Fix confirmed findings (same inline-vs-delegate rule); if a fix touches code, return to step 1.

**Exit condition:** full suite green AND `/code-review` findings resolved. Only then, if the project has a web UI and the change affects it, visually validate in the browser (claude-in-chrome) before reporting done. Skip the visual check for backend, CLI, or library projects.

**6. Summarise, commit, ask about merge.**
Report against the plan file: what was planned vs built, any deviations and why, test/review results, and open follow-ups. If the change alters anything user-facing (features, usage, install, config), update `README.md` to match. Mark the plan done (move it to `docs/completed/`) once the work ships. Commit with a descriptive message. Ask the Human whether to merge to main and push — never do so automatically.
