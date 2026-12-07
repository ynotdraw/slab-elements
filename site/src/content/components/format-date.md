---
title: Format Date
group: Data
element: '<time>'
tags: [slab-format-date]
summary: "A date or time, written the way the reader's language writes it, in a machine-readable <time>."
example: |
  <div class="stack">
    <p>Pour day: <slab-styled-format-date datetime="2026-12-14" format-options='{"dateStyle":"full"}'></slab-styled-format-date></p>
    <p>First truck: <slab-styled-format-date datetime="2026-12-14T07:30:00" format-options='{"timeStyle":"short"}'></slab-styled-format-date></p>
    <p lang="fr">Coulage : <slab-styled-format-date datetime="2026-12-14" format-options='{"dateStyle":"long"}'></slab-styled-format-date></p>
  </div>
usage: |
  <slab-format-date
    datetime="2026-12-14T07:30:00Z"
    format-options='{"dateStyle":"medium","timeStyle":"short"}'
  ></slab-format-date>
---

Set `datetime` to a date, such as "2026-12-14" or "2026-12-14T07:30:00Z", or the `dateTime` property to a `Date`, and it's written with [`Intl.DateTimeFormat`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat#options) in the language of the nearest `lang`, or the browser's when there's none. Unset, it's now. It renders a `<time>` whose `datetime` is the date as an ISO string, so search engines, extensions and scripts can still read it.

Set `format-options` to `Intl.DateTimeFormat` options as JSON, or the `formatOptions` property to the object, such as `{"dateStyle":"long"}`, `{"weekday":"long"}` or `{"timeStyle":"short","timeZone":"America/Chicago"}`. Unset, `Intl` writes the date alone, numerically, such as "12/14/2026".

A date with no time, such as "2026-12-14", is that day wherever the reader is, as it is on a `<time>`. `new Date("2026-12-14")` is midnight UTC, which is the day before west of Greenwich, so Format Date doesn't read it that way. A date that doesn't parse renders nothing.

For "3 minutes ago" instead, use [Relative Time](/components/relative-time/).
