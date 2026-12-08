---
'slab-elements': minor
---

Adds Scroll Area, `<slab-scroll-area>`: a scrolling region whose scrollbars are parts you style, rather than the browser's. What's slotted scrolls natively, so the wheel, touch, the keyboard, find in page, `scrollIntoView()`, scroll snapping and screenreaders work as on any scrolling element. Only the browser's own scrollbars are hidden, and a scrollbar for each direction that overflows is laid over the edge instead, with a thumb that's dragged and a track that's pressed to jump.

The viewport is a region named by `label`, and it's in the tab sequence while it overflows. `scrollTop`, `scrollLeft`, `scrollWidth`, `scrollHeight`, `scrollTo()` and `scrollBy()` are the viewport's, and it dispatches "scroll" and "scrollend". Show the scrollbars only while they're wanted with `:hover` and `:state(scrolling)`, and style the edges with `:state(overflow-y-start)`, `:state(overflow-y-end)` and their `x` versions.
