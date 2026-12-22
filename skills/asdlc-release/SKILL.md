---
name: asdlc-release
description: Cut a production release or hotfix — SemVer tag, moving prod tag, release notes. Load when the user asks to release, tag a version, or fix broken production.
---

# Production releases

Part of the asdlc workflow. "Step" numbers refer to the development workflow rule; doc paths follow the documentation layout rule.

Separate from the per-change workflow. Triggered on demand ("cut a release", "release to production", "tag vX.Y.Z"). Releases bundle several merged changes.

**Versioning:** SemVer git tags, per repo.
- `vMAJOR.MINOR.PATCH` (immutable) — the version. One per release, never moves.
- `prod` (moving) — what's live now. Repointed on each deploy.
- PATCH: fixes only. MINOR: backward-compatible features. MAJOR: breaking / migration.
- The Human gives the bump level, or the Orchestrator infers it from the diff since the last tag and confirms; compute the next tag from `git describe --tags --abbrev=0`.

**No long-lived prod branch.** The `prod` tag pins the exact live commit; branches drift.

**On release:**
1. Confirm `main` is clean and current (`git fetch`; nothing uncommitted/unpushed).
2. Version = last tag + the bump.
3. Gather changes: `git log <last-tag>..HEAD`.
4. Write `docs/releases/vX.Y.Z-<yyyymmdd>.md`:
   - **Summary** — one paragraph, what and why.
   - **Changes** — grouped (features / fixes / internal), human-readable, not raw commits.
   - **Migration / install** — DB migrations, config/env changes, new deps, infra steps, in apply order. "None." if none.
   - **Known issues & TODOs** — unresolved or deferred items, with pointers.
5. Commit the doc, then `git tag -a vX.Y.Z -m "<summary>"`.
6. With the Human's OK: push the tag, then mark it live: `git tag -f prod vX.Y.Z && git push -f origin prod`. If the repo has a GitHub remote: `gh release create vX.Y.Z -F docs/releases/vX.Y.Z-<yyyymmdd>.md`.

**Hotfix (prod broken, `main` not shippable):**
- Branch from the `prod` tag, never `main`: `git switch -c hotfix/<x> prod`.
- Fix + test, tag a PATCH bump (`vX.Y.Z+1`), deploy (repoint `prod`), write the release doc.
- Cherry-pick / merge the fix back to `main` — or the next release reintroduces the bug.
- If `main` IS shippable, skip this: fix → merge to main → cut the next release normally.

**"What's in production?"** `git describe --tags prod`. **"What's staged but not shipped?"** `git log prod..<latest-tag>`.

Never tag or push a release without confirmation.

<!-- asdlc by Anthony Sun (anthonysun.ai) · MIT · https://github.com/auslei/asdlc -->
