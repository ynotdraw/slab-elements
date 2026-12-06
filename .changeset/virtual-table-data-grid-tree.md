---
'slab-elements': minor
---

Adds `virtual` to Table, Data Grid and Tree, as Listbox and Combobox have, for thousands of rows. Only the rows in or near view are laid out, and spacers take the room of the rest, so the scrollbar is the size it would be with all of them. Rows are taken to be the same height as each other.

A `virtual` Table or Data Grid scrolls, so give it a block size. What scrolls is the new `::part(scroller)`, which fills it, and its Head, Body and Foot are laid out as a table inside that, in the new `::part(table)`, which is where a width such as `inline-size: 100%` goes. It gets `aria-rowcount` and each row `aria-rowindex`, so screenreaders still count every row. A row with focus in it, or a Data Grid's row with the Tab stop, stays in the accessibility tree when it's scrolled away from, and Data Grid's keys move to rows that aren't rendered.

A `virtual` Tree scrolls in `::part(tree)`, so give that a block size. Each rendered Tree Item gets `aria-posinset` and `aria-setsize`, counted among its siblings.

Also, a Tree with thousands of Tree Items mounts many times faster, and a Tree Item's text, and so its name, no longer includes the text of comments in it, such as the markers a framework's template leaves.
