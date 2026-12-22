---
'slab-elements': minor
---

Adds `virtual` to Grid List, as Listbox, Table and Tree have. Only the rows in or near view are laid out, for a Grid List with thousands, and the keys, typeahead and selection still reach every row. The grid gets `aria-rowcount` and each row `aria-rowindex`, and the row Tab reaches is kept while it's scrolled away from. Give `::part(grid)` a block size so it scrolls. Rows are taken to be the same height as each other.

A virtual Listbox, Combobox, Table, Data Grid, Tree or Grid List that scrolls to its selected or active row as it's laid out no longer scrolls the page to it too.
