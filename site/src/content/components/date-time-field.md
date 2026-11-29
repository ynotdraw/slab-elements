---
title: Date Time Field
group: Form
element: '<input type=datetime-local>'
tags: [slab-date-time-field]
summary: 'A date and time field built on the native datetime-local input, with a time zone select beside it.'
example: |
  <slab-styled-date-time-field label="Pour starts" min="2026-11-30T06:00" time-zone="America/Chicago" time-zones="America/New_York America/Chicago America/Denver America/Los_Angeles" value="2026-12-02T07:30">
    <span slot="description">In the job site's time zone. Trucks leave the plant an hour before.</span>
  </slab-styled-date-time-field>
usage: |
  <slab-date-time-field label="Starts" name="starts" time-zone-name="starts-time-zone" required></slab-date-time-field>
---

## Value and time zone

The value is a native datetime-local input's: a "yyyy-mm-ddThh:mm" time on a wall clock, such as "2026-12-02T07:30", with no offset. The time zone says whose wall clock it is. It's an IANA name, such as "America/Chicago", and the browser's own unless `time-zone` sets another. The person can change it from the select beside the input.

```html
<form>
  <slab-date-time-field
    label="Starts"
    name="starts"
    time-zone="America/Chicago"
    time-zone-name="starts-time-zone"
    value="2026-12-02T07:30"
  ></slab-date-time-field>
</form>
```

That form submits `starts=2026-12-02T07:30` and `starts-time-zone=America/Chicago`, as an input and a select with those names would, so a server gets both without parsing an offset. Without `time-zone-name`, only the value is submitted.

Changing the time zone keeps the value, so 07:30 stays 07:30 and is a different moment. `valueAsDate` is that moment as a `Date`, and setting it writes the `Date`'s wall-clock time in the field's time zone. A native datetime-local input's `valueAsDate` is always `null`, since it has no time zone. When clocks go back and a time happens twice, it's the earlier one, and when they go forward and a time never happens, it's moved forward by the gap.

```js
const field = document.querySelector('slab-date-time-field');

field.valueAsDate.toISOString(); // "2026-12-02T13:30:00.000Z"

field.timeZone = 'America/New_York';
field.valueAsDate.toISOString(); // "2026-12-02T12:30:00.000Z"
```

The select lists every time zone the browser knows, or only the ones in `time-zones`, as space-separated names. Each shows its offset from UTC at the value's date, such as "America/Chicago (GMT-6)", in the language of the nearest `lang`. The current time zone is always listed, and one the browser doesn't know falls back to the browser's own. The select is named by the field's label and then by its own, "Time zone", which `time-zone-label` or `registerStrings()`'s `dateTimeFieldTimeZone` changes.

`min`, `max` and `step` are the input's, and are wall-clock times too. A read-only field's select is disabled, since a native select has no `readonly`, and its time zone is still submitted.

## Keyboard

| Key      | What it does                                                 |
| -------- | ------------------------------------------------------------ |
| Tab      | Moves through the input's date and time, then to the select. |
| Up, Down | Steps the focused part of the date or time.                  |
| Enter    | Submits the field's form.                                    |
