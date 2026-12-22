---
title: Month Field
group: Form
element: '<select> + <input type=number>'
tags: [slab-month-field]
summary: 'A month of a year, with the value and validity of a native month input, which desktop Firefox and Safari show as a plain text box.'
example: |
  <slab-styled-month-field label="Billing month" min="2026-01" max="2026-12" value="2026-10" required>
    <span slot="description">Invoices close on the last day of the month.</span>
  </slab-styled-month-field>
usage: |
  <slab-month-field label="Expires" name="expires" autocomplete="cc-exp" required></slab-month-field>
---

It's an `<input type="month">` in every browser. The value is a "yyyy-mm" string, such as "2026-10", and `min`, `max`, `step`, `valueAsDate`, `valueAsNumber`, `stepUp()` and `stepDown()` mean what they mean on one. The controls are a native `<select>` of the months, named in the reader's language, and a native number input for the year, in the order the language writes them, so Japanese puts the year first.

The value stays empty until both are filled in. While only one is, the field is `badInput`, as a native input is with part of a date typed, and its validity message asks for both. `autocomplete="cc-exp"` fills a card's expiry month and year, and `bday` a birthday's.

The group is named by `label`, and each control by it and then its own label, "Month" and "Year" unless you set `month-label` and `year-label`, so a screenreader reads "Expires Month". Lay the controls out with `::part(fields)`.

## Keyboard

| Key                    | What it does                                                       |
| ---------------------- | ------------------------------------------------------------------ |
| Tab, Shift+Tab         | Moves from the month to the year, and out of the field.            |
| Up and down arrows     | Steps the year, or chooses the month before or after, as natively. |
| A letter, on the month | Chooses the next month starting with it, as a native select does.  |
| Enter, on the year     | Submits the form.                                                  |
