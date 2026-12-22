From: session discussion 2026-12-22, and the backlog item `on-demand-skills-20261218.md` (folded in as section 2; deleted on approval).

Outcome (2026-12-23): sizing and the on-demand skills shipped. The project loop worked in the benchmark pilot but had gaps and cost 1.6× the previous version; it is replaced by the Epic run in docs/completed/epic-run-20261223.md, which also takes over the open pilot.

# Workflow sizing, on-demand skills, and the project loop

## Motivation
- The workflow handles one feature well. A project that spans several distinct areas has no home: each feature stops twice for the Human (plan approval, merge question), and nothing ties the features to one goal.
- Every rule loads into every session and every sub-agent (~23,000 characters, ~6,000 tokens). Some parts are needed only now and then. Adding a project loop to the always-on rules would make this worse.

## Goal
- Every request is sized early into one of three paths, and the size picks the flow.
- A large project runs feature after feature without stopping, and hands over to the Human at each milestone.
- The always-on rules get smaller, not larger.

## Decisions

### Sizing
Step 0 gains a short sizing step. Three sizes, each mapping to one path:

| Size | Meaning | Path |
|---|---|---|
| **Fix** | Tweak, hotfix, mechanical edit | No plan, current branch |
| **Feature** | One request, one area | One plan, one branch — today's loop |
| **Project** | Several distinct areas that can ship separately | Roadmap, milestones, outer loop |

- Sizes pick a flow. They are not effort estimates.
- State the size and the reason in one line. Don't ask unless it is a close call between Feature and Project.
- **Feature is the default.** "One request = one plan" stays. Project size is chosen only with the Human's agreement.
- **Re-size on evidence.** A Fix that turns out to add behaviour stops and becomes a Feature. A Feature that turns out to span distinct areas is flagged, with a recommendation.

### On-demand skills
The always-on core keeps the feature loop (steps 0–6), flag-and-recommend, scope control, and sizing. These move to skills:

| Skill | Replaces | Loaded when |
|---|---|---|
| `asdlc-release` | rule `production-releases` | Cutting a release or a hotfix |
| `asdlc-claude-md` | rule `repo-claude-md-guidance` | Editing a `CLAUDE.md` |
| `asdlc-ui` | rule `frontend-design` | The feature touches a UI |
| `asdlc-brainstorm` | "Brainstorm" and "Stack" in `dev-workflow` | The idea is fuzzy, or a new project has no stack |
| `asdlc-project` | new | The request is sized as a Project |

- **The core names the skill to load** ("sized as Project → load `asdlc-project`"). It does not rely on the skill's description matching. Skill listings get trimmed when many plugins are installed, and names survive trimming while descriptions may not.
- Skill ids are new; the three retired rule ids leave the manifest.

### Project loop (`asdlc-project`)
- **Roadmap doc**: `docs/plans/<slug>-roadmap-<date>.md`. Holds the goal, the features in order with dependencies, each feature's acceptance criteria, the milestones, and a status line per feature.
- **One approval up front.** The Human approves the roadmap and its acceptance criteria. Per-feature plans are written just in time, start with `From:` the roadmap, and are not re-approved — unless a plan has to change an approved criterion.
- **Milestone = hand-over point.** A milestone is a set of features after which something works and can be checked. A small project has one milestone and runs straight through.
- **Branches.** A project branch `project/<slug>` off `main`. Each feature branches from it and merges back into it automatically once step 5's exit condition holds. The Human merges the project branch to `main` at each milestone — never automatic.
- **Per feature**, the loop runs steps 1–6 as today, minus the two Human stops (plan confirmation, merge question).
- **Stop and report** — do not push on — when:
  - an approved acceptance criterion cannot be met or must change;
  - the review cap (2 rounds) is hit with findings left;
  - the requirement turns out to be flawed, or a later feature's assumption is broken by an earlier one;
  - a test would need deleting or weakening;
  - there is a data-loss or security risk.
- **State lives in the roadmap.** Statuses are updated as features finish, so a new session or `/clear` resumes from the first unfinished feature. Each feature can start from a fresh context.
- **Milestone report**: each feature's criteria and how they were verified, deviations, open findings, then the merge question.

### Installer migration
Existing installs hold the retired rule blocks in `CLAUDE.md`. `manifest.json` gains a top-level `retired` list of rule ids. `AGENTS.md` step 4 gains one line: for each retired id, run `merge.mjs <CLAUDE.md> <id> --remove` (a no-op when the block is absent). `check.mjs` verifies no retired id is also a live module.

## Assumptions
- Skills load in the main session when named by a rule. To be confirmed in section 2 with a real install.
- Developer sub-agents never need these five skills, so they save the context too.
- The saving is modest: about a quarter of the always-on text. The main gain is that the project loop adds nothing to it.

## Rejected
- **Run every feature, then hand over once.** Mistakes compound; a wrong guess in feature 1 is found after feature 5. One milestone gives the same behaviour when the Human wants it.
- **Moving the whole workflow into skills.** A skill loads only when the model decides to. The plan-test-review core must always apply.
- **Effort sizes (S/M/L/XL) or "sprint".** Nothing here is estimated or time-boxed.
- **Auto-merge to `main`.** Breaks "ask; never automatically".
- **Approving every feature plan.** That is the stop count this plan removes.

## Acceptance criteria
1. `dev-workflow` defines exactly three sizes — Fix, Feature, Project — each with its path, and names the skill to load for Project, fuzzy ideas, UI work, releases, and `CLAUDE.md` edits.
2. Every skill named in a rule exists as a `skill` module in `manifest.json`, and `node scripts/check.mjs` is green.
3. The rule-type modules total no more than 17,500 characters (23,225 today).
4. `production-releases`, `repo-claude-md-guidance` and `frontend-design` are no longer rule modules; their content lives in the matching skills, and no rule refers to them by the old section name.
5. Re-installing over an old install leaves no retired block in the target `CLAUDE.md` and keeps unmanaged content intact.
6. `asdlc-project` states: the roadmap's location and contents, one up-front approval, automatic merges into the project branch only, the five stop conditions, and hand-over at each milestone.
7. *(hand-checked, benchmark)* `bench` t1 (fix) completes with no plan file; t2 (feature) produces one plan; t4 (new project, fuzzy idea) still passes its 6 workflow checks.
8. *(hand-checked, pilot)* One real multi-feature project runs through the loop: roadmap approved once, features merged into the project branch without a stop, a hand-over at the milestone. Record what it cost and what went wrong in `docs/research/`.

## Sections
1. [x] **Sizing** — `rules/dev-workflow.md`: sizing step in step 0, re-size rule, pointers to skills; trim the plan-trigger wording in step 1 that sizing now covers.
2. [x] **On-demand skills** — create `skills/asdlc-release`, `asdlc-claude-md`, `asdlc-ui`, `asdlc-brainstorm`; remove the three rules and the Brainstorm/Stack text; fix cross-references in `dev-workflow` and `docs-layout`.
3. [x] **Project loop** — `skills/asdlc-project/SKILL.md`; one line in `rules/docs-layout.md` for roadmap files.
4. [x] **Installer** — `manifest.json` (`retired`, new modules, `requires`/`recommends`), `AGENTS.md` migration line, `scripts/check.mjs` retired-id check, `bench/run.mjs` installs skills too (it copies only rules and agents today), tests in `scripts/`.
5. [x] **Docs** — `README.md` (sizes, project loop, flowchart, "Using it" table), `assets/workflow.svg` if the flowchart changes.
6. [ ] **Benchmark and pilot** — benchmark done; pilot open — criteria 7 and 8.

Sections 1–3 touch different files and can run in parallel; 4 follows 2 and 3; 5 and 6 come last.

## Deviations
- **A Fix is lighter than first written.** The first wording sent a Fix through steps 4–6, which meant a full review and a merge question for a typo. It is now: make the change, cover it with a test, run the suite, commit. In the benchmark that took the fix task from 2 min / $1.33 to 0.5 min / $0.50 (one run each).
- **Only Project size asks first.** Fix and Feature are stated and started; Project is recommended and waits for a yes.
- **`merge.mjs --remove` changed.** With no such block it now leaves the file byte-for-byte alone and says so; with one, it closes only the gap the block leaves. The old code re-flowed blank lines across the whole file, which the upgrade path would have run on every install.
- **Retired blocks are stripped on every install**, not only when a rule is merged. For a project install, retired blocks in `~/.claude/CLAUDE.md` are reported and removal is offered, not done unasked.
- **Project loop details added in review:** a `blocked` feature is never resumed without the Human's decision; feature branches are `feature/<slug>-<feature>` and plans `<slug>-<feature>-<date>.md`; backlog files stay until their feature is planned; the roadmap moves to `docs/completed/` in the last milestone's commit, before the merge question.
- **Skills carry the source line** like rules and agents; the attribution test now covers them.
- **`check.mjs` takes an optional manifest path**, so its retired-id check can be tested.
- **Benchmark:** `bench/run.mjs` installs skills and allows the Skill tool. The t4 hidden check now recognises Python's `test_*.py` names — it had counted a tests-only commit as code. This edits a hidden test after a run; flagged to the Human.
- **Benchmark gained** a previous-version arm (`--arms P --prev-ref <ref>`), a project-sized task (`t5-project`), process checks, and token and sub-agent columns. It also now excludes the machine's global `CLAUDE.md` from every arm, which `--setting-sources project,local` did not do.
- `assets/workflow.svg` was left as is; the README flowchart and text carry the change.

## Verification
- Criteria 1–6: `node scripts/test-workflow-sizing.mjs`, plus `check.mjs`, `test-merge.mjs`, `test-attribution.mjs`, `test-plugin-diet.mjs`, `bench/test-lib.mjs`. Rules total 16.4k characters (was 23.2k).
- Criterion 7 (benchmark, arm B, Opus, one run each, 2026-12-22, after the isolation fix): t1 fix — no plan, hidden 3/3; t2 feature — one plan, hidden 4/4; t4 new project — brainstorm and stack docs, 3 backlog items, plan, tests committed before code, 6/6. No Skill call was refused. An earlier run the same day gave the same picture but had the global rules stacked on top, so it does not count.
- Criterion 8 (pilot): done as a three-arm benchmark, not on a real project — see `docs/research/project-loop-pilot-20261222.md`. The loop works (7/7 process checks, 14/14 hidden tests) but cost 1.6× the previous version on that task, with no gain in correctness. A real-project pilot is still open.

## Follow-ups
- **Pilot the project loop on a real multi-feature project.** The benchmark pilot shows it works, not that it pays.
- `docs/backlog/project-loop-delegation-20261222.md` — the loop carried twice the tokens; delegate each feature.
- `docs/backlog/bench-stack-test-runner-20261222.md` — the benchmark can't run a non-Node stack's tests.
- A roadmap lives only on the project branch until the first milestone merges, so `main` shows no sign of a project in progress.
