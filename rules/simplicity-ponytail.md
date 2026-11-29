## Simplicity (Ponytail)

Default to the simplest solution that fully works. The ladder in order: does it need to exist → stdlib → native platform feature → already-installed dep → one line → minimum code. Stop at the first rung that holds.

**i18n is never a simplification target.** Any component with bilingual copy, locale-conditional layout, or CJK typography must be fully spec'd for both locales before the first line is written. "Minimum code" on an i18n path creates rework.
