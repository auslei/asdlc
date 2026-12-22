---
name: asdlc-claude-md
description: What belongs in a repo CLAUDE.md versus README.md, and how nested CLAUDE.md files divide up. Load before creating or editing any CLAUDE.md.
---

# What belongs in a repo CLAUDE.md

A repo `CLAUDE.md` is working memory for Claude Code — only what changes how Claude acts in *this* repo and isn't already inherited from the asdlc rules (the always-on blocks in your global or project `CLAUDE.md`, plus the asdlc skills). Keep it lean.

**Belongs in CLAUDE.md:** project-specific build/test/run commands, stack conventions that differ from the default (package manager, naming, logging helper, file-size limits), architecture notes that affect where code goes, non-obvious gotchas, and interface contracts for the repo's own modules.

**Belongs in README.md (not CLAUDE.md):** anything written for a human reader — project pitch, feature tours, usage examples, API walkthroughs, install narratives, screenshots. Claude reads the code; it doesn't need the prose.

**Never in CLAUDE.md:** anything the asdlc rules and skills already say — the dev workflow, release process, simplicity ladder, docs layout, "ask when unclear / plan first / test every change." Don't restate inherited rules; they apply automatically.

**Flag and recommend:** if the Human asks to add something to a repo CLAUDE.md that's human-facing documentation with no bearing on how Claude writes code, say so and recommend putting it in README.md instead. Don't silently comply.

**Nested CLAUDE.md — information hiding.** A subtree earns its own CLAUDE.md only when it has conventions the root doesn't carry. When it does, treat parent and module like encapsulated units:
- The root knows the module's **public contract** (what it's for, how you interact with it) and points to the nested file — it never restates the module's internals.
- The nested file documents **only its own subtree**. It may reference the parent's public contract (like importing a base class), but never copies parent or global rules.
- **No upward leakage:** if the root needs an internal detail to work, that detail is part of the module's contract — promote it, don't duplicate it downward.
- A nested file that only echoes the root or global gets folded up.

<!-- asdlc by Anthony Sun (anthonysun.ai) · MIT · https://github.com/auslei/asdlc -->
