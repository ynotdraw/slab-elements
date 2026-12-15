---
'slab-elements': minor
---

Adds Floating Panel, `<slab-floating-panel>`: a non-modal dialog that floats over the page like a window. Drag its label to move it, or its resize handle to resize it from its bottom corner on the inline end. Both handles are buttons, so the arrow keys move and resize it too, 10 pixels at a time or 50 with Shift. Slot icons into `move-icon` and `resize-icon` to show them in place of the handles' text.

It's a Dialog, so `show()`, `open`, `close()`, `returnValue`, `<form method="dialog">`, "toggle" and "close" work as they do there, and Escape closes it. It's kept inside the viewport. `x`, `y`, `width` and `height` are where it is and how big, in pixels, once it's moved or resized, and setting them puts it there. Listen for "positionchange" and "sizechange" to save where someone left it.
