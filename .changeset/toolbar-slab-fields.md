---
'slab-elements': patch
---

Fixes the arrow keys, Home and End leaving a Slab field in a Toolbar, such as a Text Field or Number, instead of moving its caret or changing its value. They're the field's own there, as they already were for a native `<input>`.
