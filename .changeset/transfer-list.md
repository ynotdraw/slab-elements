---
'slab-elements': minor
---

Adds Transfer List, `<slab-transfer-list>`: two Listboxes with Add, Add all, Remove and Remove all buttons between them, for choosing some of a long list by moving them from one side to the other. Put a Listbox in its `source` slot and one in its `target` slot. The Options in `target` are its `values`, submitted under its `name` one entry each, as a `<select multiple>`'s are, and it has `required`, validity and form reset like any Slab form control. An Option keeps its place wherever it moves, double-clicking moves one, and screenreaders are told what moved and where. An Autocomplete works in either slot, and Add all and Remove all then move only what its filter shows.

Listbox and Autocomplete no longer throw in development when they have no Options, so one can start empty or be emptied.
