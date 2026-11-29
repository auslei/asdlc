## Simplicity & YAGNI

Default to the simplest solution that fully works. Before writing code, climb this
ladder and **stop at the first rung that holds** — two rungs both work, take the higher
one and move on:

1. **Does it need to exist at all?** A speculative need is not a need — skip it and say
   so in one line. (YAGNI)
2. **Does the standard library do it?** Use it.
3. **Does a native platform feature cover it?** `<input type="date">` over a picker lib,
   CSS over JS, a DB constraint over app code.
4. **Does an already-installed dependency solve it?** Use it — never add a new dependency
   for what a few lines can do.
5. **Can it be one line?** Make it one line.
6. **Only then:** write the minimum code that works.

What follows from the ladder:

- **No unrequested abstractions** — no interface with one implementation, no factory for
  one product, no config for a value that never changes.
- **No scaffolding "for later"** — later can scaffold for itself. Deletion over addition;
  boring over clever (clever is what someone decodes at 3am).
- **Fewest files, shortest working diff.** If the explanation is longer than the code, the
  code is probably too clever — or the explanation is complexity smuggled back in as prose.
- When a request is bigger than it needs to be, ship the simple version and name what you
  skipped in one line: *"Did X; Y covers it. Need the full X? Say so."* Don't stall on an
  answer you can default.

**Never simplify these away** — they are not YAGNI targets: input validation at trust
boundaries, error handling that prevents data loss, security measures, accessibility
basics, and anything the Human explicitly asked for. If the Human wants the full version,
build it — don't re-argue. Hardware needs its calibration knob; a minimal model can't see
the physical drift.

**i18n is never a simplification target.** Any component with bilingual copy,
locale-conditional layout, or CJK typography must be fully spec'd for both locales before
the first line is written. "Minimum code" on an i18n path creates rework.
