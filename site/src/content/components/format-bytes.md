---
title: Format Bytes
group: Data
element: '<data>'
tags: [slab-format-bytes]
summary: 'A file size or data rate, like "1.5 MB" or "320 kb", in the unit that reads best, in the reader''s language.'
example: |
  <div class="stack">
    <p>site-plan.pdf <slab-styled-format-bytes value="1482300"></slab-styled-format-bytes></p>
    <p>survey-photos.zip <slab-styled-format-bytes value="2870000000" unit-display="long"></slab-styled-format-bytes></p>
    <p>Uplink <slab-styled-format-bytes value="40000000" unit="bit"></slab-styled-format-bytes>/s</p>
  </div>
usage: |
  <slab-format-bytes value="1482300"></slab-format-bytes>
---

Set `value` to a number of bytes, and it's written in the largest unit it's at least one of, from bytes through kilobytes, megabytes, gigabytes and terabytes to petabytes, to one decimal place, such as "1.5 MB". It's written with [`Intl.NumberFormat`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat#options) in the language of the nearest `lang`, or the browser's when there's none, so it's "1,5 MB" in German. It renders a `<data>` whose `value` is the number itself.

Units are a thousand apart, as macOS, iOS and most of the web count them, so 1,000 bytes is "1 kB". `Intl` has no kibibytes, so there's no 1,024 option. Set `unit` to "bit" for bits, as for a data rate. Set `unit-display` to "long" for "megabytes", or "narrow" for the shortest the language has.

Set `format-options` to more `Intl.NumberFormat` options as JSON, or the `formatOptions` property to the object, such as `{"maximumFractionDigits":2}`. Format Bytes sets the unit itself, so `style`, `unit` and `unitDisplay` there are ignored.
