From: docs/backlog/attribution-promotion-20261218.md

Outcome: shipped 2026-12-18 — merged to main, reinstalled to ~/.claude; Cite button and badge checked on GitHub.

# Attribution: credit travels with every install, and users have easy ways to share

## Motivation
asdlc is free (MIT) and the Human wants people to use it — and, when they do, to credit and link back to the work. Today an install copies the rules into a `CLAUDE.md` with no pointer back to the repo, so the MIT notice is lost and nobody downstream knows where the rules came from.

## Goal
- Every installed copy carries a short source line back to the repo.
- Users get three easy ways to credit it: a badge, a citation, a one-line mention.
- No pressure and no licence change: MIT stays.

## Usability
- A user installs asdlc → their `CLAUDE.md` blocks and agent files each carry one hidden source comment. They never need to do anything.
- A user who likes it reads "If you use it" in the README → copies the badge, or clicks GitHub's "Cite this repository".

## Decisions
- **Source line inside each block**, written by `merge.mjs`, as an HTML comment (hidden when rendered, ~15 tokens a block):
  `<!-- asdlc by Anthony Sun (anthonysun.ai) · MIT · https://github.com/auslei/asdlc -->`
  Inside the block (not in the START marker), so existing installs' markers still match and re-installs stay idempotent.
- **Agents:** the same comment at the end of each agent file (they're copied verbatim, not merged).
- **Badge:** a shields.io "built with asdlc" badge in the asdlc violet (#6d28d9), linking to the repo.
- **CITATION.cff:** minimal (title, author, repo, website anthonysun.ai, licence). GitHub then shows "Cite this repository".
- **README "If you use it":** star, badge snippet, keep the source lines, cite, share. Short and friendly.
- **Installer report (AGENTS.md step 5):** one line pointing to "If you use it". No nagging.
- MIT unchanged; the source line is how the existing notice requirement travels.
- Confirmed with the Human: credit as "Anthony Sun", plus anthonysun.ai.

## Rejected
- A stricter licence (e.g. CC BY) just for attribution — friction for adopters, and MIT already requires the notice.
- Putting the credit in the START marker — would break matching for blocks already installed.
- A visible (rendered) credit line in users' `CLAUDE.md` — clutter in someone else's file.

## Acceptance criteria
- [x] `mergeBlock` output contains the source line exactly once, on first install and after re-install (test).
- [x] `removeBlock` still strips the whole block, source line included (test).
- [x] Both agent files end with the source line; `check.mjs` still passes.
- [ ] `CITATION.cff` parses and has `cff-version`, `message`, `title`, `authors`; GitHub shows "Cite this repository" after push.
- [x] README has "If you use it" with a badge snippet that renders, and the badge appears near the top of asdlc's own README.
- [x] AGENTS.md step 5 mentions "If you use it" in one line.
- [x] README + CONTRIBUTING swept (layout lists `CITATION.cff`).

## Sections
1. [x] `scripts/merge.mjs` + `scripts/test-merge.mjs` — source line, tests first.
2. [x] Agent files — source line.
3. [x] `CITATION.cff`.
4. [x] README "If you use it" + badge; AGENTS.md line; sweep.
5. [ ] Checks; after merge, reinstall to `~/.claude` and check on GitHub.

## Verification
- Acceptance tests (`scripts/test-attribution.mjs`) committed first and failing; now pass. Remaining after merge: GitHub shows "Cite this repository", badge renders, global reinstall carries the source line.
