---
'slab-elements': minor
---

Adds Image Compare, `<slab-image-compare>`: two images, or anything else, laid over each other, with a divider that's dragged, or moved with the keyboard, to compare before and after. Slot them into "before" and "after". `value` is where the divider is, as a percentage, and pressing anywhere on the comparison moves it there. Set `orientation` to "horizontal" for a divider that moves up and down.

The divider holds a visually hidden range input, so it's focused and read as a slider named by `label`, "Divider" in English unless it's set, and screenreaders on phones can move it with a swipe. It dispatches "input" and "change" as a range input does. Style it through `::part(divider)` and `::part(handle)`, with a `handle` slot for an icon, and `:state(dragging)`.
