## Documentation layout

All project docs live under `docs/`, one file per item, named `<slug>-<yyyymmdd>.md` (slug = short kebab-case; date = when created, except `completed/` which uses the completion date, and `ops/` which uses plain descriptive names and is updated in place):

| Folder | Holds | Date |
|--------|-------|------|
| `docs/plans/` | Active implementation plans (step 1), and project roadmaps (`<slug>-roadmap-<yyyymmdd>.md`) | created |
| `docs/releases/` | Release notes, one per version (see the `asdlc-release` skill) | created |
| `docs/backlog/` | Scoped-but-not-started work, one item per file | created |
| `docs/research/` | Findings, scoping, source surveys, brainstorm outcomes, stack choices — reference, kept permanently | created |
| `docs/completed/` | Plans whose work shipped; moved here from `docs/plans/` | completed |
| `docs/ops/` | Living operational reference (loader schedules, runbooks, catalogs) — updated in place, not dated | n/a |

**Lifecycle:**
- A doc's **folder is its status** — a plan in `docs/plans/` is active; moving it to `docs/completed/` (renamed with the completion date) marks it done.
- **Promoting a backlog item:** review it, write a fresh plan in `docs/plans/` (update/rename an existing partial plan rather than duplicating), then delete the backlog file once its work is fully planned or done.
- **Cross-link, don't orphan:** a plan's first line names its backlog/research origin (e.g. `From: docs/research/nsw-local-store-20261117.md`); a completed doc keeps a one-line outcome. This preserves the trail from research → backlog → plan → shipped.
- Existing design docs stay where they are; this convention applies to new docs going forward.
