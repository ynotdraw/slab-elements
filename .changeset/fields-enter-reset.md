---
'slab-elements': patch
---

Fields submit and reset their form the way native ones do.

- Enter in a field submits the form with its first submit button, so the "submit" event has a `submitter` and that button's `name` and `value` are submitted. Nothing happens while that button is disabled.
- Resetting a form clears a date, time or number that was only partly typed, in Date Field, Time Field, Date Time Field, Date Range Field, their pickers and Number Field.
- A date or time that was only partly typed makes those fields invalid with `badInput`, as it does a native one, instead of being left out of what's submitted without a word.
- Number Field no longer keeps, and submits, a `value` that isn't a number.
