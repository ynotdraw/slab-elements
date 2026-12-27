---
title: Relative Time
group: Data
element: '<time>'
tags: [slab-relative-time]
summary: 'How long ago or from now a date is, like "3 minutes ago" or "in 2 days", kept current as time passes.'
example: |
  <div class="stack">
    <p>Footings poured <slab-styled-relative-time datetime="2026-11-30T08:00:00Z"></slab-styled-relative-time></p>
    <p>Inspection <slab-styled-relative-time datetime="2027-02-01T14:00:00Z"></slab-styled-relative-time></p>
    <p>Last site visit <slab-styled-relative-time datetime="2026-06-01T09:00:00Z" format-options='{"style":"short"}'></slab-styled-relative-time></p>
  </div>
usage: |
  <slab-relative-time datetime="2026-12-07T09:30:00Z"></slab-relative-time>
---

Set `datetime` to a date, such as "2026-12-07T09:30:00Z", or the `dateTime` property to a `Date`, and it says how far that is from now with [`Intl.RelativeTimeFormat`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/RelativeTimeFormat/RelativeTimeFormat#options), in the language of the nearest `lang`, or the browser's when there's none. It renders a `<time>` whose `datetime` is the date as an ISO string.

It uses the largest unit the difference is at least one of, rounded, from seconds through minutes, hours, days, weeks and months to years. While it's on the page, it keeps itself current, so "1 minute ago" becomes "2 minutes ago" without you doing anything. It renders again only when its text would change, or, from a day on, at midnight, not on a timer that ticks every second.

Less than a day is in hours. From a day on, days are counted by the calendar, in the reader's time zone, rather than every 24 hours. On a Wednesday at 1:00, something from Monday at 19:00 is "2 days ago", not "yesterday", though it was only 30 hours before.

Set `format-options` to `Intl.RelativeTimeFormat` options as JSON, or the `formatOptions` property to the object. `{"style":"short"}` writes "3 min. ago". `numeric` is "auto" unless you set it, so it's "yesterday" and "now" rather than "1 day ago" and "in 0 seconds". Set `{"numeric":"always"}` for numbers throughout.

Relative times are vague on purpose. Where the reader may need the exact date, put it nearby, or in a [Tooltip](/components/tooltip/) with [Format Date](/components/format-date/).
