---
'slab-elements': minor
---

Calendar's weeks now start on its language's first day of the week when `week-start` isn't set, such as Monday in "en-GB" and "de" and Saturday in "fa", as `Intl.Locale`'s week info says. They started on Sunday in every language before. Set `week-start="0"` to keep Sunday. Browsers that can't tell a language's first day still start on Sunday. `weekStart` is now `undefined` until it's set.

Calendar has a `calendar` attribute for other calendar systems, such as "hebrew", "islamic-umalqura", "persian", "ethiopic" or "japanese", by the names `Intl` gives them. Without it, a Calendar uses its language's calendar system, so a "fa" Calendar now shows Persian months rather than Gregorian months under a Persian heading. The grid shows that calendar's months, with as many days as each has, and Page Up and Page Down move a month or a year of it. `value`, `min`, `max` and the days given to `isDateUnavailable` stay Gregorian "yyyy-mm-dd" dates, as a native date input's do.

Date Picker, Date Range Picker and Date Time Picker pass `calendar` and `week-start` to their Calendar.
