---
title: Format Number
group: Data
element: '<data>'
tags: [slab-format-number]
summary: "A number, written the way the reader's language writes it, as currency, a percent, a unit or compact, in a machine-readable <data>."
example: |
  <div class="stack">
    <p>Concrete: <slab-styled-format-number value="6270" format-options='{"style":"currency","currency":"USD"}'></slab-styled-format-number></p>
    <p>Cured: <slab-styled-format-number value="0.72" format-options='{"style":"percent"}'></slab-styled-format-number></p>
    <p>Haul: <slab-styled-format-number value="18.4" format-options='{"style":"unit","unit":"mile"}'></slab-styled-format-number></p>
    <p>Poured to date: <slab-styled-format-number value="1284000" format-options='{"notation":"compact"}'></slab-styled-format-number> pounds</p>
  </div>
usage: |
  <slab-format-number
    value="1234.5"
    format-options='{"style":"currency","currency":"USD"}'
  ></slab-format-number>
---

Set `value`, and it's written with [`Intl.NumberFormat`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat#options) in the language of the nearest `lang`, or the browser's when there's none, such as "1,234.5" in English and "1.234,5" in German. It renders a `<data>` whose `value` is the number itself, so scripts can still read it.

Set `format-options` to `Intl.NumberFormat` options as JSON, or the `formatOptions` property to the object, such as `{"style":"currency","currency":"USD"}`, `{"style":"percent"}`, `{"style":"unit","unit":"kilometer"}` or `{"notation":"compact"}`. A percent's value is a fraction, as `Intl` formats one, so 0.72 is "72%". A value that isn't a number renders nothing.

For a file size, use [Format Bytes](/components/format-bytes/), which picks the unit for you. To let someone type a number written this way, use [Number](/components/number/) with the same `format-options`.
