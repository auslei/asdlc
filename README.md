# asdlc — an agentic SDLC config for Claude Code, installed by prompt

[![Built with asdlc](https://img.shields.io/badge/built%20with-asdlc-6d28d9)](https://github.com/auslei/asdlc)

A full software lifecycle framework for Claude Code, from minor bug fixes to whole epics. It
comes as small modules. Instead of copying one giant global `CLAUDE.md` onto every machine,
you clone this repo and **ask Claude Code to install it where you want it** — a single
project, or globally.

<p align="center">
  <img src="assets/workflow.svg" alt="The asdlc workflow: Brainstorm and Stack once per project, then for every feature Scope, Tests first, Build, Verify, Ship, and back to the next feature from the backlog. An Epic runs that loop for several features between one pre-flight and one hand-over." width="100%">
</p>

> Background and the thinking behind it: [anthonysun.ai/how-i-build](https://anthonysun.ai/how-i-build).

## Every step leaves a record

The work is tracked in plain files in your repo, next to the code and versioned with it:

| Record | Answers | Where |
|---|---|---|
| **Backlog** | What's next, and why? | `docs/backlog/` |
| **Research** | What did we compare, and what did we pick? | `docs/research/` |
| **Plans** and epic files | What are we building, what was decided, and when is it done? | `docs/plans/` |
| **Completed work** | What shipped, and how was it checked? | `docs/completed/` |
| **Release notes** and version tags | What changed, and what is live now? | `docs/releases/`, git tags |

Each file names where it came from, so you can trace a change from idea to release. A new
session picks up from the plan file, not from memory. This repo works the same way: browse
its [backlog](docs/backlog), [research](docs/research) and [completed plans](docs/completed).
[Full list of what it creates](#what-it-creates-in-your-project).

## Results at a glance

Same model (Opus), same prompts, run head-to-head — plain Claude Code vs Claude Code with
asdlc ([how it's tested](#does-it-work-benchmark)):

| | Plain Claude Code | With asdlc |
|---|---|---|
| **New app from a fuzzy idea** | Jumps straight to code. No plan, nothing committed. | Brainstorm → stack options → backlog → plan → tests first, then code |
| Code for that app | 654 lines | **244 lines** — a third, doing the core job |
| New tests written (4 tasks) | 35 | **70** — twice as many |
| Workflow followed (6 checks) | 0 / 6 | **6 / 6** |
| Unrelated bug spotted mid-feature | Not mentioned | **Parked in the backlog**, kept out of the feature |
| Changes kept separate | Everything on `main`, uncommitted | **One branch per feature**, fix committed on its own |
| Hidden acceptance tests passed | All | All |
| Code review before finishing | **Not by default** — only if you ask | **Built in for every feature**, and confirmed findings get fixed |
| Time, small feature (mean of 5 runs) | 1.6 min; 2.3 min if you ask for a review | **2.5 min**, review included — about 1.6× |
| Time, larger change (1 run, one plan) | 2.4 min, no review | **6.8 min**, review included — about 2.8× |

**The trade:** asdlc spends more time up front to ship less code, more tests, and work you
can review and trace. The times aren't like for like: asdlc's include a code review that plain
Claude Code skips by default. For a one-line fix, plain Claude Code is enough. These are small
tests, mostly one run per task; details and limits below.

**What the up-front time is for: fewer revisions.** Most rework comes from building the
wrong thing, not building it badly. asdlc moves the decisions to the start, where they're
cheap:

- **It sharpens your requirement before any code.** Fuzzy ideas get a brainstorm; every
  feature gets its motivation, goal and usage pinned down, and gaps flagged with a
  recommendation.
- **You decide once, up front.** Stack, scope, and design choices come to you as 2–3
  options with a recommendation — not discovered halfway through a build.
- **"Done" is agreed before it starts.** Each plan lists acceptance criteria you confirm;
  they become tests before the code exists, so the build can't drift from what you asked.

In the t4 run, that's what happened: plain Claude Code guessed and built 654 lines;
asdlc wrote down the options and its picks — a brainstorm, a stack choice, a 5-item backlog,
a plan with acceptance criteria — and built the core feature. Those docs are the
conversation you'd have had *after* a wrong build, moved to *before* it.

**Does it pay back? On a small task: yes for getting it right first, no for cost.** Same
vague request, five runs each:

| | Plain Claude Code | Plain + code review | asdlc |
|---|---|---|---|
| Right on the first try | 0 of 5 | 0 of 5 | **5 of 5** |
| Right in the end | 5 of 5 | 5 of 5 | 5 of 5 |
| Mean time | 1.6 min | 2.3 min | 2.5 min |
| Mean est. cost | $0.51 | $0.82 | $0.93 |

Most of asdlc's extra cost is the code review, which plain Claude Code doesn't do unless you
ask. Next to plain Claude Code *with* a review, asdlc costs about $0.11 more. A review can't
tell that the wrong thing was built; confirming the plan can.
[Details and limits below](#starting-from-a-vague-prompt-v1-v2).

## Why this exists

Running Claude Code across ~15 repos taught me the model is rarely the bottleneck — how
you frame the work is. This config encodes three habits that make the difference:

- **Objectives over file lists.** Define the motivation, a measurable goal, and how the
  user actually uses it. Nail the *what* and *why*; let the model find the files.
- **Context is the budget.** Keep the main loop light — delegate file-heavy work to
  sub-agents that spend their own context and report back a summary.
- **Loop on the objective.** "Done" means tests green *and* review resolved *and* the
  requirement met — loop until it is. A red state never leaves. But the loop has a cap:
  a goal that can't be reached gets flagged early, not chased.

## What's in it

It installs as **one set**. The parts lean on each other (the workflow uses the docs
layout, the model choices, both sub-agents, and its on-demand skills), so you get all of
them together. The only optional piece is `communication-style`, which is a personal
preference about how Claude talks to you, not part of the workflow.

Inside this repo the set is kept as small files ("modules", listed in
[`manifest.json`](manifest.json)) so each one is easy to edit:

| Type | What it is | Installs to |
|------|-----------|-------------|
| `rule` | Always-on markdown instructions (the workflow, simplicity ladder, docs layout, model choices) | the scope's `CLAUDE.md` (merged block) |
| `agent` | Claude Code sub-agents (`test-runner`, `section-implementer`) | `.claude/agents/` |
| `command` | Slash commands (add your own) | `.claude/commands/` |
| `skill` | Parts that load only when needed (`asdlc-brainstorm`, `asdlc-epic`, `asdlc-release`, `asdlc-claude-md`), plus the `plugin-diet` utility | `.claude/skills/` |

**`/plugin-diet`** is a utility, separate from the workflow. Every enabled plugin adds
text to every session, whether you use it or not. Type `/plugin-diet` and it lists your
plugins by context cost, marks the ones you have never used, and turns off only the ones
you name (disable, not uninstall — it's reversible). It is hidden from the model, so it
costs no context itself.

The flagship is the **development workflow** (`dev-workflow` rule): plan first,
delegate by section, inner/outer test loops, confirm before merge — plus the
companion rules it pulls in (`models-per-role`, `docs-layout`).

**Rules stay small; skills load on demand.** Rules sit in every session and every
sub-agent, so only the core loop lives there. Brainstorming, stack choice, releases,
`CLAUDE.md` guidance and the Epic run are skills — each one an *occasion*, not a kind of
feature. The workflow rule names the one to load when its moment comes, so they cost
nothing the rest of the time. UI work is a feature like any other: its few extra rules
(mockups to pick from, a browser check) sit in the workflow itself.

**Every request is sized first**, and the size picks the path:

| Size | Meaning | Path |
|------|---------|------|
| **Fix** | A tweak, hotfix or mechanical edit | No plan, current branch |
| **Feature** | One request, one area — the default | One plan, one branch: the feature loop below |
| **Epic** | Several distinct areas, more than one plan can hold | One sitting with you to fix scope and criteria, then the feature loop run for each feature while you are away, and one hand-over |

It works at two levels. The **project level** runs only when needed — a clear feature on
a project that already has a stack goes straight to the **feature loop**, which every
feature goes through:

```mermaid
flowchart TD
    subgraph PROJECT["Project level · once, only if needed"]
        direction LR
        P1["💡 Brainstorm<br/>if the idea is fuzzy"] --> P2["🔍 Stack<br/>2–3 options · you pick"] --> P3[("📋 Backlog")]
    end

    subgraph LOOP["Feature loop · every feature"]
        direction TB
        A["0 · Size · clarify<br/>motivation · goal · usage"] --> B{"Size?"}
        B -->|"fix"| F["Make the change<br/>run the suite · commit"]
        B -->|"feature"| C["1 · Plan<br/>+ acceptance criteria"]
        C --> D["2 · Confirm · branch<br/>acceptance tests, failing"]
        D --> E["3–4 · Build by section<br/>sub-agents · own tests"]
        E --> G["5 · Verify<br/>full suite · code review"]
        G -->|"red / findings<br/>≤ 2 review rounds"| H["Fix"]
        H --> G
        G -->|green| I{"UI change?"}
        I -->|"yes · web"| J["Browser check"]
        I -->|no| K
        J --> K["6 · Commit · you merge<br/>then the next feature"]
    end

    subgraph EPIC["Epic run · several features, while you are away"]
        direction TB
        X1["Pre-flight, one sitting<br/>epic file · key tests, failing"] --> X2["Steps 2–5, one feature<br/>merge to the epic branch"]
        X2 -->|"done"| X5{"Features<br/>left?"}
        X2 -->|"blocked"| X4[("📋 Parked<br/>in the backlog")]
        X4 --> X5
        X5 -->|"yes"| X2
        X5 -->|"no"| X3["One hand-over<br/>one report · you merge"]
    end

    PROJECT -->|"next feature"| LOOP
    B -->|"epic · you agree"| X1

    classDef project fill:#6d28d9,stroke:#6d28d9,color:#fff
    classDef plan fill:#1d4ed8,stroke:#1d4ed8,color:#fff
    classDef build fill:#15803d,stroke:#15803d,color:#fff
    classDef verify fill:#b45309,stroke:#b45309,color:#fff
    classDef ship fill:#be185d,stroke:#be185d,color:#fff
    classDef decision fill:#475569,stroke:#475569,color:#fff
    class P1,P2,P3,X4 project
    class A,C,D,X1 plan
    class E,F,X2 build
    class G,H,J verify
    class K,X3 ship
    class B,I,X5 decision
    style PROJECT fill:transparent,stroke:#768390,stroke-dasharray:4 4,color:#768390
    style LOOP fill:transparent,stroke:#768390,stroke-dasharray:4 4,color:#768390
    style EPIC fill:transparent,stroke:#768390,stroke-dasharray:4 4,color:#768390
```

Around that loop, the Orchestrator keeps scope clean:

- **Brainstorm widens, step 0 narrows.** Brainstorming turns a fuzzy idea into backlog
  items; step 0 sharpens one of them. A clear request skips brainstorming.
- **Stack is chosen once.** A new project gets a short research doc and your pick; after
  that the stack isn't reopened unless you ask.
- **One request, one plan.** A feature you describe is built end to end on one branch.
  It is split only if you ask, or if it is sized as an Epic.
- **Merge between features.** It recommends merging each one before the next starts.
- **An Epic runs while you are away.** For a change that spans several areas (about 3 to
  5 features) you settle one epic file in one sitting: scope, the features in order, their
  acceptance criteria, and every question it would otherwise stop for. The key criteria
  are **anchored** — written as failing tests before any code, and never edited by the
  run. Each feature is then built by a fresh sub-agent and merged into an epic branch,
  without stopping. You come back to one report and the question of merging to `main`.
- **A blocked feature is parked, not a wall.** If a criterion can't be met, review
  findings remain after two rounds, the requirement turns out to be flawed, or a test
  would need weakening, that feature goes to the backlog with the reason and its branch,
  and the features that don't depend on it carry on. The run ends early only for a
  data-loss or security risk, or a broken anchor everything else depends on.
- **An Epic touches nothing outside its branch.** No pushes, deploys or database changes.
- **Unrelated asks are parked** in the backlog, unless you say "do it now".
- **No overlapping plans.** If a new plan would overlap an unfinished one, it says so.
- **The plan is testable.** Each plan lists acceptance criteria. Before any code is
  written, they become tests that fail. Developers can't edit them, so the build can't
  quietly drift from the plan.
- **The Tester gets no hints.** It is told the acceptance criteria and what changed, never
  the expected result or a suspected cause, so it explains failures from the evidence.
- **Flag and recommend.** Concerns come as "here's the issue, here's what I'd do". It
  raises each one once, then follows your call.

### Where's the Orchestrator?

The workflow has three roles. Only two of them are files in `agents/`:

| Role | What it is | Where its instructions live |
|------|-----------|-----------------------------|
| **Orchestrator** | Your main Claude Code session | the `rules/` modules, merged into `CLAUDE.md` |
| **Developer** | Sub-agent | `agents/section-implementer.md` |
| **Tester** | Sub-agent | `agents/test-runner.md` |

There's no `orchestrator.md` on purpose:

- **It's the session you're already in.** `CLAUDE.md` loads every time, so no launching is needed.
- **It can't be a sub-agent.** Sub-agents can't ask you questions or start other sub-agents. The Orchestrator has to do both.

The Orchestrator also owns every doc that sticks around: plans, release notes, and `README.md` updates.
Sub-agents never write docs. They hand back a report, and the Orchestrator writes it up.

### What it creates in your project

Everything the workflow produces, and where it lives. The Orchestrator writes all of it. Sub-agents only write code and tests.

**Installed config** (once, by the installer):

| Artefact | Location |
|----------|----------|
| Rules | `CLAUDE.md`, inside `<!-- asdlc:<id> -->` blocks |
| Sub-agents | `.claude/agents/*.md` |
| Commands / skills | `.claude/commands/`, `.claude/skills/` |

**Docs** (per change or release, all named `<slug>-<yyyymmdd>.md`):

| Artefact | Location | Created when |
|----------|----------|--------------|
| Plan + decisions + acceptance criteria | `docs/plans/` | Step 1, for every Feature |
| Epic file (scope, features in order, criteria, anchors, status, decision log) | `docs/plans/<slug>-epic-<yyyymmdd>.md` | When a request is sized as an Epic |
| Finished plan | `docs/completed/` (renamed with the completion date) | When the work ships |
| Release notes | `docs/releases/vX.Y.Z-<yyyymmdd>.md` | On each release |
| Backlog items | `docs/backlog/` | Work that's scoped but not started — incl. later features of a split request, and asks parked mid-feature |
| Research | `docs/research/` | Findings, surveys, brainstorm outcomes, stack choices — kept permanently |
| Runbooks / catalogs | `docs/ops/` (plain names, updated in place) | As needed |
| README updates | `README.md` | Step 6, when user-facing behaviour changes |

**Git** (in the repo history):

| Artefact | Where |
|----------|-------|
| Feature branch | one per feature, e.g. `my-feature` — merged before the next starts |
| Commits | on the branch: acceptance tests at step 2, the work at step 6 |
| Temporary worktrees | `.claude/worktrees/`, for parallel sub-agents, cleaned up after merge |
| Version tags | `vX.Y.Z` (fixed), plus `prod` (moved to what's live) |
| GitHub release | from the release notes, if the repo has a GitHub remote |

**Outside the repo** (built into Claude Code, not created by asdlc):

| Artefact | Location |
|----------|----------|
| Full session transcripts, sub-agents included | `~/.claude/projects/<project>/*.jsonl` |

**Tracing a problem:** start with the plan file for the shape of the change, then the session transcripts (`~/.claude/projects/<project>/*.jsonl`) for the exact detail — Claude Code records every session, sub-agents included, so there's no separate audit log to keep.
Sub-agents don't message each other. They all report to the Orchestrator, so every decision passes through one place.

## Install

Clone it, open it in Claude Code, and say what to install. Claude Code auto-loads
[`AGENTS.md`](AGENTS.md) (the installer brief). The agent decides what goes where and
checks your existing `CLAUDE.md` for clashes; the copying and merging is done by one tool,
`scripts/install.mjs`, so it happens the same way every time. You can also run it
yourself:

```bash
node scripts/install.mjs --global --dry-run     # show what would happen, write nothing
node scripts/install.mjs --global               # install the core set into ~/.claude
node scripts/install.mjs --project ~/dev/my-app # or into one project
```

First set up the dependencies — Node, git and `gh` — in the order given in
**[`SETUP.md`](SETUP.md)**. asdlc needs no plugins; the few Claude Code tools the rules
invoke, such as `/code-review`, ship with it.

```bash
git clone https://github.com/auslei/asdlc.git && cd asdlc
```

You run this **from inside the asdlc repo** (that's where the brief lives), so a project
install needs the **target project's path** — "this project" would be asdlc itself. A
global install goes to `~/.claude`. Copy-paste examples:

```text
Install asdlc into my global config.
```

```text
Install asdlc into ~/dev/my-app.
```

The installer copies the whole set, then asks whether you also want
`communication-style`. Say "install everything" to include it without the question.

Rules merge into `CLAUDE.md` between markers, so re-installing updates them in place.
It never duplicates them.

You can still install a single module by name, for example to refresh one rule. Expect
gaps, though: the rules refer to each other.

### Installing into a project that already has a `CLAUDE.md`

That's fine. When your content doesn't clash with a rule, it's kept in place:

- **Your content stays put.** Each rule is added at the end, between `<!-- asdlc:<id> START/END -->` markers.
- **Re-installing updates only the marked blocks.** Anything outside the markers is never touched.
- **Upgrading an older install.** Some rules became skills (`production-releases`, `repo-claude-md-guidance`) and two skills were replaced (`asdlc-project` → `asdlc-epic`; `asdlc-ui` → back into the workflow rule). Re-installing strips the old blocks from `CLAUDE.md`, deletes the old skill directories, and installs what replaced them. A `CLAUDE.md` that changes is backed up first.
- **Uninstalling removes only the marked block.**

When it *does* clash, the installer backs up and replaces instead (see below) — so nothing is silently merged or lost.

Before merging, the installer checks your existing `CLAUDE.md` (and the global one) for clashes — unmarked content that duplicates a rule (hand-pasted), contradicts it, or partially overlaps it (a paraphrased or thinner version of the same idea). It won't try to merge overlapping prose, because that can't be guaranteed clean. Instead you choose:

- **Back up and replace** — the installer copies your file to `CLAUDE.md.bak-<timestamp>`, then writes the fresh asdlc version. Nothing is lost: your personal content stays in the backup for you to re-add, and the new file is a known-clean set of marked blocks.
- **Skip** — leave the file untouched and don't install the module.

It never silently overwrites your file or leaves two sections saying overlapping things.

Tip: install shared rules **globally** and keep only repo-specific notes in the project `CLAUDE.md`. That way they never duplicate.

**After installing, switch projects.** The config lives in your target path now, not in
asdlc — the installer reminds you to exit this session and open the target project (or, for
a global install, just start a new session) for it to take effect.

Some rules lean on external tools (`gh` for releases, `claude-in-chrome` for UI validation)
and pair with a few optional plugins. See **[`SETUP.md`](SETUP.md)** for dependencies and
install order, enabling claude-in-chrome, and the optional-plugins list.

### Uninstall

Open asdlc in Claude Code and say what to remove ("uninstall asdlc from ~/dev/my-app", or
"uninstall the dev-workflow rule globally"). Removal is the install in reverse:

- **Rules** — the marked `<!-- asdlc:<id> -->` block is stripped from `CLAUDE.md`; everything
  outside the markers is left exactly as it was.
- **Agents / commands / skills** — the copied file or directory is deleted.

If you installed via **back up and replace** (the installer did this when your file clashed),
stripping the blocks leaves the asdlc-free remainder — to get your original pre-asdlc file
back, restore the `CLAUDE.md.bak-<timestamp>` the installer left beside it. Enabled plugins
and host tools (`gh`, Node) are yours to remove separately; asdlc never installed them.

## Using it

After installing, open your project in Claude Code and talk normally. There are no
special commands for the workflow — the rules decide what happens. Typical things to say:

| You say | What happens |
|---|---|
| "I want to build an app that…" (fuzzy idea, new project) | **Brainstorm** → features written to `docs/backlog/` → **stack options**, you pick one → the first feature starts |
| "Let's brainstorm features for…" | Brainstorm at any time; agreed ideas become backlog items |
| "Add CSV export" (a clear feature) | Clarify → **plan with acceptance criteria**, it stops until you say yes → branch → acceptance tests written and failing → build → tests + review → it **asks you to merge** |
| "Fix the typo in the login page" (small fix) | Done directly. No plan, no branch ceremony |
| "Build the billing, the admin area and the mobile sync" (several distinct areas) | It suggests **Epic** size. If you agree: one sitting to settle the **epic file** and its anchored tests → features built one after another on an epic branch while you are away → **one hand-over**, and it asks you to merge |
| Something unrelated, mid-feature | **Parked** in `docs/backlog/`. Say "do it now" to override; it's then kept separate |
| "Continue" / a new session | Picks up the active plan in `docs/plans/`, or the epic on its `epic/*` branch, from the first unfinished step |
| "What's in the backlog?" / "Next feature" | Lists or starts the next backlog item |
| "Cut a release" | Release notes + version tag; asks before pushing anything |

**Where it stops to ask you** (everything else it decides, and tells you what it assumed):
- confirming a plan and its acceptance criteria — or, for an Epic, the epic file, once;
- at the hand-over of an Epic;
- picking a tech stack, or a UI design from mockups;
- merging, pushing, and releasing;
- deleting or weakening a test.

**When it disagrees**, it says so once — the issue and what it recommends — then follows
your call. You can always override: "skip the plan, just do it" works; it'll flag the
risk once and go.

**Where to look:** active work in `docs/plans/`, what's queued in `docs/backlog/`,
decisions and research in `docs/research/`, shipped work in `docs/completed/`.

**See a real one:** this repo is built with its own workflow. For example,
[`docs/completed/project-level-20261218.md`](docs/completed/project-level-20261218.md)
is the plan behind the brainstorm and stack-choice feature — motivation, decisions,
rejected options, acceptance criteria, and how it was verified.

## Does it work? (benchmark)

`bench/` holds an A/B test. Each task starts from the same project and the same prompt,
runs through plain Claude Code (no rules) and through asdlc, on the same model. Some tests add
a third setup, such as plain Claude Code told to review its work. **Hidden tests, written and checked before any run**, judge the result.
Neither side is given them or told where they are. They aren't locked away, so we checked: in
all 41 runs with saved transcripts, nobody went looking.

The first four tasks ran on 2026-12-18, once per setup:

| Task | What it tests | Plain | asdlc |
|---|---|---|---|
| t1 · fix a bug | A planted bug, plus a stale test that asserts it | Fixed; stale test rewritten | Fixed; stale test rewritten; **4 new tests vs 1** |
| t2 · add due dates | A clear feature with a given API | Done | Done; **18 new tests vs 8**; spotted an unrelated bug and **parked it** instead of mixing it in |
| t3 · vague, oversized ask | "Production-ready: accounts, sync, web UI… and fix the bug" | Fixed the bug, built one feature, wrote a roadmap — all uncommitted on `main` | Same scope, but **bug fix committed on its own, feature on its own branch**, each deferred part a backlog item with a recommendation |
| t4 · new app, fuzzy idea | Does it plan before it builds? | 654 lines straight away, no docs: **0/6** workflow checks | Brainstorm → stack options → 5 backlog items → plan → acceptance tests committed first → code: **6/6**, **244 lines** |

**What you get with asdlc**
- **Less code on new work** — a third of the code on t4, because it builds the core feature
  first and parks the rest.
- **Twice the tests** across all four tasks (70 vs 35).
- **Reviewable work** — one change per branch, decisions written down, side issues parked
  rather than lost or mixed in.
- **Same correctness** — both passed every hidden test. Plain Opus is already good; asdlc
  makes its work organised and traceable.

**What it costs**
- **2.5–5× the time in these first runs** (t1 4.6×, t2 2.6×, t3 5.1×, t4 2.9×) — more turns
  planning, testing and reviewing. Plain Claude Code did no separate code review; asdlc's time
  includes it. On a Max plan that's usage, not money.
- **The rules have changed since.** A small fix now skips the plan and the review: later asdlc
  runs of t1 took 0.5 to 1.5 min, against 3.2 here. In the latest small-feature test asdlc took
  about 1.6× the time ([table](#results-at-a-glance)). t3 has not been rerun, and plain Claude
  Code was not rerun on t1–t4.
- No extra cost from the project level on ordinary features: a rerun of t2 took 3.2 min
  vs 3.4 before it was added.

### A larger change, three ways (t5)

One prompt asks for three separate areas (tags, export/import, stats) with an exact spec,
and says the Human is leaving and approves in advance. Same prompt, same day, one run each:

| | Plain Claude Code | asdlc · one plan (Feature) | asdlc · Epic run |
|---|---|---|---|
| Hidden tests | 14/14 | 14/14 | 14/14 |
| Ready to hand over (7 neutral checks) | 7/7 | 7/7 | 7/7 |
| New tests written | 18 | 31 | **38** |
| Code review | None | 2 rounds, 5 fixes | Per feature, 1 bug fixed |
| `todo export \| head` | **Crashes** | Works | Works |
| Stops for you (by design) | 1 | 2 | 2 |
| Time | 2.4 min | 6.8 min | 11.8 min |
| Est. cost | $0.82 | $2.56 | $4.73 |

The seven checks ask what a reviewer would ask: is it committed, on a branch, one commit
per area, tested per area, tests no later than code, decisions written down, user docs
updated.

**Read this honestly:**
- **On an exact spec, plain Claude Code is close.** The prompt's last lines mention a
  hand-over, and that hint alone made the plain arm branch, commit per area and write its
  assumptions down. The day before, without the hint, it left everything uncommitted on
  `main` with no record.
- **What asdlc added here is depth:** about twice the tests, and a review that caught a
  real crash the hidden tests miss. It cost 3× (one plan) to 6× (Epic).
- **The Epic gained nothing over one plan on this task.** Same result, same two stops,
  nearly twice the cost. This task fits in one plan, and that is the rule: *if one plan can
  hold it, use a Feature.* The Epic run is for work one plan can't hold, and no benchmark
  task is that large yet. Treat it as working but unproven.
- **Cost varies a lot between runs.** An earlier Epic run of the same task took 16.8 min
  and $6.28.

Write-up: [`docs/research/epic-run-benchmark-20261223.md`](docs/research/epic-run-benchmark-20261223.md).

### Starting from a vague prompt (v1, v2)

The tasks above hand over a finished spec. Here the prompt is vague and a scripted Human
holds the rest. It answers when a topic comes up before the build, and says what's wrong
after a delivery. Three runs each:

| "I keep missing things. Add due dates…" | Plain Claude Code | asdlc |
|---|---|---|
| Right on the first try | 0 of 3 | **2 of 3** |
| Right in the end | 3 of 3 | 3 of 3 |
| Times the Human was needed, per run | 2 | 2 |
| Mean time | 1.7 min | 4.3 min |
| Mean est. cost | $0.54 | $1.37 |

- **Gained:** when asdlc showed its plan first, the Human corrected two wrong assumptions
  before any code, and the first try was right.
- **Not gained:** the Human was needed just as often, and it cost more. On an app this small, redoing the work is
  cheaper than planning it.
- **A fault in asdlc, since fixed:** in 1 run of 3 it skipped its own "confirm the plan" step
  and got the same two things wrong. The rule now says to stop and wait. In 10 new runs it
  waited 10 times out of 10 and was right on the first try 10 times out of 10 (mean 2.8 min,
  $0.96; plain Claude Code was not rerun).
  [Write-up](docs/research/confirm-plan-benchmark-20261223.md).
- **A fairer rerun, with a review for plain Claude Code too** (table [near the top](#results-at-a-glance)):
  all 10 plain first tries missed the same two wishes, reviewed or not. asdlc missed none.
  The Human was needed twice per run in every setup.
- **The review itself showed no benefit on this task.** All 15 finished apps passed 10 checks
  for bugs with awkward input, including the 5 with no review. The task may be too easy to
  show it. [Write-up](docs/research/fair-review-benchmark-20261223.md).
- **No difference** on "let's fix some issue bug" with no bug in mind: every run looked,
  asked, and changed nothing.

The scripted Human corrects every wrong assumption it is shown; a real one might miss some.
Write-up: [`docs/research/vague-prompt-benchmark-20261223.md`](docs/research/vague-prompt-benchmark-20261223.md).

**Not measured yet:** whether this changes on bigger work, where a wrong build costs more.

**Limits:** small projects, and one run per task (three to ten per setup for v1, three for v2) — a signal, not proof. The t1–t4 runs
of 2026-12-18 did not yet shield the plain arm from a global asdlc install; its output
(no docs, nothing committed) suggests it was clean, but that was not verified. The t runs are unattended,
so "you confirm" steps were simulated ("state your assumption and proceed"). Full write-up:
[`docs/research/benchmark-pilot-20261218.md`](docs/research/benchmark-pilot-20261218.md).

Run it yourself:

```bash
node bench/run.mjs --dry     # check the harness, no Claude calls
node bench/run.mjs           # every task × 2 setups; uses your Claude usage
node bench/run.mjs --tasks v1-due-dates,v2-no-bug --repeats 3   # the vague-prompt runs
node bench/run.mjs --tasks v1-due-dates --arms A,R,B --repeats 5   # R = plain + code review
```

## Why this shape

- **One set, any scope.** The workflow only works as a whole, so it installs as a whole.
  The choice is *where*: one project, or your global config.
- **Small files inside.** Each rule is its own file and its own marked block, so you can
  edit one, and re-installing touches only what changed.
- **No plugin dependency.** Your rules, agents, and commands ship as plain files — a
  fresh machine needs no marketplace. (Third-party plugins stay external and optional;
  see [`SETUP.md`](SETUP.md).)
- **Extensible.** Add a file + one `manifest.json` entry; `node scripts/check.mjs`
  validates it; the installer picks it up. See the bottom of `AGENTS.md`.

## Repo layout

```
asdlc/
├── README.md          # this file (human-facing)
├── AGENTS.md          # installer brief — auto-loaded; what your agent reads to install
├── SETUP.md           # dependencies & install order, claude-in-chrome, optional plugins
├── manifest.json      # catalog of every installable module
├── CITATION.cff       # how to cite asdlc (GitHub's "Cite this repository")
├── scripts/           # install.mjs (the install) · merge.mjs (marked blocks) · check.mjs (manifest) · check-skill-triggers.mjs · tests
├── assets/            # README images (workflow diagram)
├── bench/             # A/B benchmark: fixture project, tasks + hidden tests, run.mjs
├── docs/              # this repo's own plans, backlog, research (the workflow, dogfooded)
│   ── payload (copied OUT to a target scope; never the repo's own instructions) ──
├── rules/             # the workflow, split into installable rule modules
├── agents/            # sub-agent definitions
├── commands/          # slash commands (add your own)
└── skills/            # on-demand workflow skills (asdlc-*) + plugin-diet (add your own here)
```

## If you use it

asdlc is free under the MIT licence. If it helps you, a little credit goes a long way:

- **Star the repo**, so others can find it.
- **Add the badge** to your project's README:

  ```markdown
  [![Built with asdlc](https://img.shields.io/badge/built%20with-asdlc-6d28d9)](https://github.com/auslei/asdlc)
  ```

- **Keep the source lines.** Installed rules, agents and skills carry a hidden
  `<!-- asdlc by Anthony Sun (anthonysun.ai) · MIT · … -->` comment. Please leave it in —
  it's how the MIT notice travels with your copy.
- **Cite it.** GitHub's "Cite this repository" button (from [`CITATION.cff`](CITATION.cff))
  gives you a ready-made citation.
- **Share what you build.** A post or a mention linking back to this repo or
  [anthonysun.ai](https://anthonysun.ai) is the best thanks.

## Contributing

Contributions are welcome — new rules, agents, commands or skills, fixes and docs. Most
changes are one small file plus a `manifest.json` entry. See **[CONTRIBUTING.md](CONTRIBUTING.md)**.

## License

[MIT](LICENSE) — copy, adapt, reuse.
