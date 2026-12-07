---
'slab-elements': minor
---

Popover, Menu, Select, Combobox, Tooltip, Hover Card, Date Picker, Date Range Picker and Date Time Picker have `align` and `offset`. `align` lines the popup up with its anchor's start edge, center or end edge, and `offset` moves it that many pixels farther from its anchor, on top of any margin on its part. Both follow the popup when it flips. The date pickers also have `placement`, to open their calendar above the field.

Nothing changes unless you set them, with one fix: in a right-to-left page, Combobox's listbox and the date pickers' calendars now line up with the right edge of the field, where its text starts, rather than the left. Combobox and the date pickers now also flip to the other edge when they'd run off the side of the screen.

Placement is now set as inline styles on the popup's part, not by selectors in the component's styles. A `position-area` you set on the part through `::part()` still wins.
