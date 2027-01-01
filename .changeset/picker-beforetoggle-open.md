---
'slab-elements': patch
---

Date Picker, Date Range Picker and Date Time Picker no longer throw when their button is clicked and a "beforetoggle" listener sets `open`. They also match `:state(open)` when that happens. With such a listener, closing one now dispatches "toggle", and a half-picked range in Date Range Picker is dropped.

Date Time Picker no longer matches `:state(open)` after it's removed from the page while open, and shows the right time when its `value` is set while it's out of the page.
