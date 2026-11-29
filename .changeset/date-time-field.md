---
'slab-elements': minor
---

New component: Date Time Field (`slab-date-time-field`), a date and time field around a native `<input type="datetime-local">`, with a native select of time zones beside it.

- `value` is the native input's "yyyy-mm-ddThh:mm" wall-clock time, and `min`, `max`, `step` and validity are the input's own.
- `time-zone` is an IANA name, such as "America/Chicago", and the browser's own when unset. The person can change it from the select, which lists every time zone the browser knows, or those in `time-zones`, each with its offset from UTC at the value's date. Changing it dispatches "input" and "change" and keeps the value.
- The value is submitted under `name`, and the time zone under `time-zone-name` when it's set.
- `valueAsDate` is the moment the value is in its time zone, and setting it writes that moment's wall-clock time.
- Name the select with `time-zone-label`, or with `dateTimeFieldTimeZone` in `registerStrings()`.
