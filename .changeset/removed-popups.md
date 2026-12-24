---
'slab-elements': patch
---

Fixes popups that were removed, or moved to another place in the page, while open. The browser closes them as they go, but `open` stayed true, so setting it again did nothing. `open` is now false in Combobox, Date Picker, Date Range Picker, Date Time Picker, Hover Card, Popover, Select, Tooltip and Tour. A Tooltip or Hover Card that's moved also keeps describing its anchor to screenreaders.

Popover, Hover Card and Tour also return focus to where it was when they close inside a shadow root, as they do outside one.
