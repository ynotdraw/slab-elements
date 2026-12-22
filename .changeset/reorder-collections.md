---
'slab-elements': minor
---

Grid List, Listbox, Table and Data Grid take `reorderable`, as Tree does, so the user can put their rows or Options in order. Drag one and drop it before or after another (a touch drags a Table's handle at once, and a Grid List row or Option once it's held for half a second, so a swipe still scrolls), or hold Control or Command and Shift and press Up or Down. The item is moved in the DOM and dispatches "move", and screenreaders are told where it landed.

- Grid List rows drag by anywhere but a control in them.
- Listbox Options move among those in the same Option Group. Moving one doesn't change what's selected.
- Table and Data Grid rows get a handle column, a `<button>` at the start of each body row, with a `handle` slot for a grip icon. Name it with `reorder-label` and `reorderRowLabel`.
- Each has `instructions-label` and `movedLabel` to word what screenreaders hear, and the moved item and its neighbours get `:state(grabbed)`, `:state(drop-before)` and `:state(drop-after)` while dragging.
