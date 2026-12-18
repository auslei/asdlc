From: session discussion (2026-12-18). Independent of other items; fits with docs/backlog/on-demand-skills-20261218.md if frontend-design becomes a skill.

# Visual checks for non-web UIs

**Why:** the frontend rule's visual check covers web only (claude-in-chrome). Mobile and desktop apps have no defined check, so today the rule just says to flag it and recommend one.

**Idea:** pick a check per platform, the way web uses claude-in-chrome:

| Platform | Likely check |
|---|---|
| Mobile (iOS / Android) | simulator or emulator + screenshots |
| Desktop app | computer-use (screenshots, clicks) |
| CLI / terminal UI | run it and read the output |

**Open points:**
- Which tools to depend on (Xcode simulator, Android emulator, computer-use) and how SETUP.md installs them.
- Whether this lives in the rule or a `frontend-design` skill (see the on-demand skills item).
