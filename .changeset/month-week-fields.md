---
'slab-elements': minor
---

Adds Month Field, `<slab-month-field>`, and Week Field, `<slab-week-field>`: a month or an ISO week of a year, with the value, attributes and validity of a native `<input type="month">` or `<input type="week">`, in every browser. Desktop Firefox and Safari show those inputs as plain text boxes, so each is made of a native `<select>` and a native number input instead.

The value is a "yyyy-mm" or "yyyy-Www" string, and `min`, `max`, `step`, `valueAsDate`, `valueAsNumber`, `stepUp()` and `stepDown()` work as they do on the native input. Month Field names its months in the reader's language and puts the year first where the language does, and `autocomplete="cc-exp"` fills a card's expiry. Week Field shows the days each week runs, such as "Week 52, Dec 21 – 27". While only one of the two controls is filled in, the field is `badInput`. Rename the controls' labels with `month-label`, `week-label` and `year-label`.
