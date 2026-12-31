---
'slab-elements': patch
---

Calendar, Date Picker, Date Range Picker and Date Time Picker render several times faster. Calendar reuses its date formatters, and a picker's Calendar isn't rendered until the picker is first opened. There's nothing to change, unless something of yours, such as a test, looks for the Calendar inside a picker that hasn't been opened.
