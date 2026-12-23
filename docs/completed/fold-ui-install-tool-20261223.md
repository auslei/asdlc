From: session discussion 2026-12-23, after the Epic work (docs/completed/epic-run-20261223.md). A skill-trigger probe that day loaded `asdlc-release` and `asdlc-claude-md` but not `asdlc-ui`.

Outcome (2026-12-23): shipped and installed globally with the new tool. `asdlc-ui` is folded into `dev-workflow`; `scripts/install.mjs` does the install; `scripts/check-skill-triggers.mjs` showed all four on-demand skills loading on the Human's machine; review is once per Feature with a fix-only second pass.

# Fold UI into the workflow; deterministic install; cost survey

## Motivation
- UI work is a feature like any other. Splitting it into `asdlc-ui` was a context saving, not a design, and its trigger ("the feature touches a UI") is the one that did not fire in the probe.
- The install is prose the agent follows. On 2026-12-23 the agent ended up writing a shell loop by hand. A deterministic task should be a tool.
- The Human wants cost (time and tokens) looked at wherever quality is not at risk.

## Goal
- The model is Epic → Feature → sections. No skill for a *kind* of feature.
- Installing is one command that does the same thing every time. The agent keeps only the judgment (what, where, and whether existing content clashes).
- Whether skills trigger is checked by a script, not by eye.
- A written list of further cost and determinism options, ranked, for the Human to pick from.

## Usability
- The Human says "install asdlc globally"; the agent runs the tool with `--dry-run`, reads what is unmanaged, then runs it for real.
- After an install, `node scripts/check-skill-triggers.mjs` says which skills load on this machine.

## Decisions
- **UI rules go back into `dev-workflow`,** where they apply: the Motivation / Goal / Usability preamble opens every plan (step 1); mockups-by-selection sits in step 0; the browser-check preference sits in step 5. `asdlc-ui` is retired (`retiredSkills`).
- **`scripts/install.mjs`** does everything mechanical: resolve the set from `manifest.json` (core, `requires`, `recommends`, `--all`, or named ids), refresh optional modules that are already installed, back up `CLAUDE.md` when it will change, merge rule blocks, copy agents/commands/skills, strip retired rule blocks, delete retired skill directories, and print what it did. `--dry-run` writes nothing and prints the content outside asdlc markers. `--replace` is "back up and replace". It refuses the asdlc repo as a target.
- **Clash judgment stays with the agent.** Whether hand-written content duplicates a rule is a reading task. The tool shows the content; the agent decides between a normal run, `--replace`, or skipping.
- **The benchmark installs through the same code,** so it tests what users get.
- **`scripts/check-skill-triggers.mjs`** runs one headless prompt per skill against the machine's own install and reports which skills loaded. It uses Claude, so it is not part of the default test chain. `--list` prints the cases without calling Claude.

## Assumptions
- Nobody depends on `asdlc-ui` by name outside this repo.
- `claude -p --output-format stream-json --verbose` keeps reporting tool calls (checked 2026-12-23, v2.1.356).

## Rejected
- **Hooks to force skill loading.** The probe shows occasion-named skills load. Folding UI in removes the one that did not.
- **An uninstall command.** The prose in `AGENTS.md` covers it and it is rare.
- **Letting the tool decide clashes.** It cannot tell a paraphrase from unrelated notes.

## Acceptance criteria
1. `dev-workflow` carries the UI rules: every plan opens with Motivation, Goal and Usability; when a look or layout is not agreed, 2–4 mockups are shown and the Human picks; the browser check prefers claude-in-chrome, and a non-web UI is flagged, not skipped. No rule or skill names `asdlc-ui`.
2. `asdlc-ui` is not a module, its directory is gone, and `retiredSkills` lists it.
3. The rule-type modules total no more than 17,500 characters.
4. `node scripts/install.mjs --project <dir>` on an empty project installs the core set: one marked block per core rule in `<dir>/CLAUDE.md`, agents and skills under `<dir>/.claude/`. `--global` does the same under the Claude config directory.
5. Over an older install it: keeps content outside the markers; strips retired rule blocks; deletes retired skill directories; refreshes an optional rule that was already installed; and writes one backup of the old `CLAUDE.md`.
6. A second run changes nothing and writes no new backup.
7. `--dry-run` writes nothing and prints the unmanaged content. `--replace` backs up, then leaves only asdlc blocks. `--all` adds optional modules. The asdlc repo itself is refused, as is a missing project path or an unknown id.
8. `AGENTS.md` tells the agent to install with `scripts/install.mjs` (dry run, judge clashes, run), and `bench/run.mjs` installs through the same code.
9. `node scripts/check-skill-triggers.mjs --list` prints one case per on-demand skill named in `dev-workflow`, without calling Claude.
10. *(hand-checked)* `check-skill-triggers.mjs`, run for real against the global install after this ships, reports each skill as loaded or not.
12. *(added 2026-12-23, see Deviations)* `dev-workflow` reviews once per Feature and never per section; a second review happens only if the fixes changed behaviour, and covers only the fix diff; the two-round cap stays. After a merge it recommends `/clear` or a new session.
11. *(hand-checked)* `docs/research/cost-determinism-survey-20261223.md` lists further options, each with saving, quality risk and a recommendation.

## Sections
1. [x] **Rule and skills** — `rules/dev-workflow.md`, delete `skills/asdlc-ui/`, `skills/asdlc-epic/SKILL.md` reference, `manifest.json`.
2. [x] **Install tool** — `scripts/install.mjs`, `AGENTS.md`, `bench/run.mjs`.
3. [x] **Trigger check** — `scripts/check-skill-triggers.mjs`.
4. [x] **Docs** — `README.md`, `SETUP.md`, `CONTRIBUTING.md`, backlog reference, the survey.

## Notes on existing tests
`test-workflow-sizing.mjs` asserts `asdlc-ui` is a skill and holds "Design by selection" and the three-part preamble; `test-epic.mjs` asserts `retiredSkills` is exactly `["asdlc-project"]`. Those move with this plan: the same content is asserted in `dev-workflow`, and the retired list gains `asdlc-ui`. Nothing is dropped.

## Verification
- Criteria 1–9, 12: `node scripts/test-install.mjs`, with the other seven check scripts — all green. Rules total 17,481 characters (budget 17,500 — nearly full).
- Criterion 10: `check-skill-triggers.mjs` against the global install, after the reinstall: `asdlc-release`, `asdlc-claude-md`, `asdlc-brainstorm`, `asdlc-epic` all loaded (one run each).
- Criterion 11: `docs/research/cost-determinism-survey-20261223.md`.
- First real use of the tool: `install.mjs --global` on the Human's machine — dry run showed one unrelated line of their own content, kept; `asdlc-ui` deleted; one backup; a second run changed nothing.
- Review: two rounds at medium (10 and 8 findings), all fixed. The last wording change (criterion 12) was not reviewed again.
- Known limit: a copy that fails part-way can leave earlier files updated. Backup names use UTC time.

## Follow-ups
- Survey options 3 and 4, and the "finish a plan" and Epic-state tools: `docs/research/cost-determinism-survey-20261223.md`.
- The rule budget is nearly used up; the next addition needs something trimmed.

## Deviations
- **Criterion 12 added at the Human's request (2026-12-23).** Their usage panel showed `/code-review` at 23% of usage and long, never-cleared sessions as the two largest items (67% and 58%, overlapping). So: one review per Feature, a second only on fixes that changed behaviour (survey options 1 and 2), and a `/clear` recommendation after each merge — the plan file is already the handoff.
- **Review round 1 hardened the tools.** `install.mjs`: checks every source before the first write and writes `CLAUDE.md` last, so a bad request changes nothing and the rules never name a skill that failed to copy (a copy that fails part-way, e.g. on permissions, can still leave earlier files updated); refuses to install into a `skills/` directory that is really the checkout's own (a symlink), while a link to a single skill is replaced by a copy; `--replace` with named ids keeps the other installed blocks; backups in the same second keep their timestamp; a retired block with no END marker is flagged, not reported as removed; refreshed modules get their dependencies. All three scripts now run through a symlinked or space-containing path (the old check silently did nothing). `check-skill-triggers.mjs` reports a failed `claude` run as a failed run, not as a skill that did not load, and rejects an unknown `--only`.
- **Review round 2 (the last):** a run that uses up its turns without loading a skill counts as a miss, not a failed run; a retired block pasted twice is removed in one run; importing a script no longer throws when `argv[1]` is not a file; the symlink test runs against a copy of the payload, not this checkout.
- **The benchmark drops a fixture's own `CLAUDE.md` before installing,** as it did before it used the tool.
