---
'slab-elements': minor
---

Tree can now be reordered, and load children when a Tree Item is expanded.

- Set `reorderable` on a Tree and the user can move Tree Items, by dragging one by its label before, after or inside another, or by holding Control or Command and Shift and pressing an arrow key. The Tree Item is moved in the DOM and dispatches "move". Screenreaders hear where it lands, from `movedLabel`, and the tree is described with the keys, from `instructions-label`. Style the drag with `:state(grabbed)`, `:state(drop-before)`, `:state(drop-after)` and `:state(drop-inside)`.
- Set `expandable` on a Tree Item to show it as having children before it has any. Each Tree Item now dispatches "toggle", a `ToggleEvent`, as it expands or collapses, so its children can be loaded then. Set `busy` while they load, and the `loading` slot shows where they go.
- A Tree Item's name no longer includes what's in its other slots.
