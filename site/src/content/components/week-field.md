---
title: Week Field
group: Form
element: '<input type=number> + <select>'
tags: [slab-week-field]
summary: 'A week of a year, with the value and validity of a native week input, which desktop Firefox and Safari show as a plain text box.'
example: |
  <slab-styled-week-field label="Timesheet week" min="2026-W40" value="2026-W52" required>
    <span slot="description">Timesheets are due the Monday after.</span>
  </slab-styled-week-field>
usage: |
  <slab-week-field label="Sprint starts" name="sprint" required></slab-week-field>
---

It's an `<input type="week">` in every browser. The value is a "yyyy-Www" string, such as "2026-W52", and `min`, `max`, `step`, `valueAsDate`, `valueAsNumber`, `stepUp()` and `stepDown()` mean what they mean on one. Weeks are ISO 8601 weeks, which start on a Monday, and a year's first week is the one with its first Thursday, so a year has 52 or 53 of them.

The controls are a native number input for the year and a native `<select>` of that year's weeks, each with the days it runs, such as "Week 52, Dec 21 – 27", in the reader's language. The year comes first, since the weeks depend on it. The value stays empty until both are filled in. While only one is, or the year has no week 53 and that's the week chosen, the field is `badInput`, as a native input is with part of a week typed.

The group is named by `label`, and each control by it and then its own label, "Year" and "Week" unless you set `year-label` and `week-label`. Lay the controls out with `::part(fields)`.

## Keyboard

| Key                | What it does                                                      |
| ------------------ | ----------------------------------------------------------------- |
| Tab, Shift+Tab     | Moves from the year to the week, and out of the field.            |
| Up and down arrows | Steps the year, or chooses the week before or after, as natively. |
| Enter, on the year | Submits the form.                                                 |
