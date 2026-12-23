---
name: asdlc-brainstorm
description: Project-level work before the feature loop — brainstorm a fuzzy idea into backlog items, and choose a tech stack for a new project. Load when the idea is fuzzy, the user asks for ideas, or no stack is chosen.
---

# Brainstorm and stack choice

Part of the asdlc workflow. These two parts sit above the feature loop (steps 0–6 of the
development workflow rule). Run only what isn't settled yet; skip the rest.

## Brainstorm (optional, any time)

Only when the Human's idea is fuzzy or they ask for ideas — a clear request skips it.

- **Widen first:** users, the core problem, what would make it worth using.
- Propose candidate features and flag weak ones.
- Record the outcome in `docs/research/<slug>-brainstorm-<yyyymmdd>.md`.
- Write each agreed feature as an ordered `docs/backlog/` item with a one-line why.

Brainstorming widens; step 0 narrows one feature. Don't mix them.

**Size the result.** If the agreed features cover several distinct areas, more than one
plan with sections can hold, say so and recommend Epic size. If the Human agrees, load the
`asdlc-epic` skill: the backlog items become the epic file's features. Otherwise features
go through steps 0–6 one at a time, from the backlog.

## Stack (new projects only)

If no tech stack is chosen yet, research one before the first feature's plan.

- Start from what the Human already uses (ask if unknown).
- Apply the **Simplicity** ladder to the stack itself.
- Check current versions, pricing and limits in docs, not memory. Scale the depth to the
  project.
- Write `docs/research/<slug>-stack-<yyyymmdd>.md` with 2–3 options and a recommendation.
  The Human picks (recommended option first).
- Then put the stack's build/test/run commands in the project `CLAUDE.md`.

A project with a stack uses it — never reopen it unless the Human asks.

<!-- asdlc by Anthony Sun (anthonysun.ai) · MIT · https://github.com/auslei/asdlc -->
