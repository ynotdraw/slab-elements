---
'slab-elements': patch
---

Date Picker, Date Range Picker and Date Time Picker no longer throw when their button is clicked and a "beforetoggle" listener sets `open`. They also match `:state(open)` when that happens.
