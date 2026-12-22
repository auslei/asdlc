---
name: asdlc-ui
description: Front-end and UI work — requirement gathering (motivation, goal, usability), design by selection from mockups, visual validation. Load when a feature touches a UI.
---

# Frontend UI design

Part of the asdlc workflow. "Step" numbers refer to the development workflow rule.

Applies to all front-end/UI work, on top of the general workflow. The Orchestrator owns these — they can't be delegated, because a sub-agent can't interview the Human (no live dialogue, no `AskUserQuestion`). Delegate only the codebase discovery that informs them (to `Explore`/`Plan`) when reads get heavy.

- **Requirement gathering (extends step 0).** Before planning a UI feature, the Orchestrator records three things as the preamble of the plan doc (next to decisions/assumptions). Assume and state each one, per step 0; ask only if the Goal is fuzzy or an answer would change the build:
  - **Motivation** — why the Human wants this change.
  - **Goal** — measurable success criteria; these become the plan's acceptance criteria. If fuzzy, propose 2-3 concrete options to pick from rather than leaving it grey.
  - **Usability** — how the end user actually intends to use it.
- **Design by selection.** When a UI element has no clear Human agreement on look/layout, don't guess — present 2-4 distinct mockups and let the Human pick. Use `AskUserQuestion` with per-option `preview` (ASCII mockups) as the mechanism; no dedicated skill.
- **Visual validation.** For the human-in-the-loop visual check at step 5's exit, prefer claude-in-chrome over Playwright — the Human and AI see the same live page. Playwright/automated UI tests still own headless CI regression. This covers **web** only: for mobile or desktop UIs there's no defined check yet — flag it and recommend how to verify it visually (e.g. simulator screenshots) rather than skipping it.

<!-- asdlc by Anthony Sun (anthonysun.ai) · MIT · https://github.com/auslei/asdlc -->
