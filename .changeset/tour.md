---
'slab-elements': minor
---

Adds Tour, `<slab-tour>` and `<slab-tour-step>`: a guided walk through a page, one step at a time. Each step is shown in a non-modal dialog beside the element its `anchor` names by `id`, placed with `placement`, `align` and `offset` as a Popover is, or in the middle of the viewport when it has none. The dialog has Back, Next and close buttons and shows how far through the tour it is. Slot an icon into `close-icon` to show it in the close button in place of its text.

Open it with `show()` or `open`, and listen for "toggle" and "change". Done on the last step sets `returnValue` to "done", so an app can remember that someone finished the tour. `::part(highlight)` is laid over the current step's anchor, for outlining it or dimming the rest of the page. Nothing on the page is blocked while it's open, and focus moves to each step and back when it closes.
