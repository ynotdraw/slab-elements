---
'slab-elements': minor
---

New components for formatting values in the reader's language with `Intl`, each in the native element for machine-readable values:

- Format Date (`slab-format-date`) writes a date or time with `Intl.DateTimeFormat`, in a `<time>`. Set `datetime`, or the `dateTime` property to a `Date`, and `format-options`, such as `{"dateStyle":"long"}`. A date with no time, such as "2026-12-14", is that day where the reader is.
- Relative Time (`slab-relative-time`) says how long ago or from now a date is, such as "3 minutes ago" or "in 2 days", with `Intl.RelativeTimeFormat`, in a `<time>`. It keeps itself current while it's on the page, rendering again only when its text would change.
- Format Number (`slab-format-number`) writes a number with `Intl.NumberFormat`, such as currency, a percent, a unit or compact, in a `<data>`.
- Format Bytes (`slab-format-bytes`) writes a file size or data rate in the unit that reads best, such as "1.5 MB" or "320 kb", in a `<data>`. Set `unit` to "bit" for bits and `unit-display` to "long" for "megabytes".

Each formats in the language of the nearest `lang`, takes `Intl` options as JSON in `format-options` or as an object in `formatOptions`, and has a styled version.
