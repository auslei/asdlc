From: Human request (2026-12-18) — "the workflow diagram looks fugly". Human picked "hero image + styled Mermaid" from three mockups.

Outcome: shipped 2026-12-18 — merged to main; checked on the live GitHub page.

# Prettier workflow diagrams

## Motivation
The README is the pitch. Its two diagrams use default Mermaid (grey boxes, long labels), which undersells the workflow.

## Goal
- A designed hero image at the top of the README: the whole flow at a glance.
- The detailed flow below stays Mermaid (editable text) but is restyled: one diagram, two groups, colour per phase, short labels.

## Usability
Visitors skim the top of the README on GitHub, in light or dark mode, often on a laptop. The hero must read on both themes without zooming.

## Decisions
- **One SVG, not two.** Cards have their own coloured fill and white text; arrows and labels are a mid grey that reads on both themes. So one file works in light and dark — no `<picture>` switching needed.
- No emoji in the SVG (rendering varies); numbered badges instead.
- Colour per phase, shared by both diagrams: project = violet, plan = blue, build = green, verify = amber, ship = pink. White text on each fill ≥ 4.5:1 contrast.
- System font stack (GitHub renders SVG as an image; no web fonts).

## Acceptance criteria
- [x] Hero SVG at the README top shows: Brainstorm, Stack (project, once) → Scope + criteria, Tests first, Build, Review + test, Ship (feature loop) → back to the next feature.
- [x] Hero reads on white and on GitHub-dark backgrounds (checked by rendering both).
- [x] Card text contrast ≥ 4.5:1.
- [x] Detail diagram: one Mermaid diagram, two labelled groups, phase colours, short labels; validates.
- [x] Nothing lost from the old diagrams: fix path skips planning, review capped at 2 rounds, red → fix loop, web-only UI check, merge → next feature.
- [x] README + CONTRIBUTING swept (repo layout lists `assets/`).

## Sections
1. [x] `assets/workflow.svg`.
2. [x] Mermaid restyle in README.
3. [x] README sweep; render checks.

## Verification
- Hero rendered in headless Chrome on #ffffff and #0d1117: readable on both. Card text 5.0–7.1:1; grey labels bold 19px (large text) at 3.9:1 / 4.9:1 — no single grey reaches 4.5:1 on both themes, so labels are large text (3:1 bar).
- Detail diagram rendered with Mermaid 11 in default and dark themes at README width. Two fixes found by looking: subgraph direction is ignored when its nodes link outside it (now the groups link to each other), and the loop needed `direction TB`.
