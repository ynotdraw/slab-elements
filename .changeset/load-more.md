---
'slab-elements': minor
---

Listbox, Combobox, Table and Data Grid can load their items as they're scrolled to. Each dispatches "loadmore" as the end of its items nears the user's view. Set `busy` while you fetch and add more, then unset it. While it's busy, it's `aria-busy`, matches `:state(busy)`, shows what's in its new `loading` slot after its items, and doesn't ask again. When there's nothing more, add nothing and leave `busy` unset.

A busy Combobox also stays open when no Option matches what's typed, so its `loading` slot shows, and waits until it isn't busy to tell screenreaders how many results there are.

Combobox can also search for Options as the user types, such as on a server. It dispatches "search" each time what's typed changes, and its new `query` property is what's typed. Set `filter` to `() => true` so it shows the Options you load rather than filtering them again.
