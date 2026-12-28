---
'slab-elements': patch
---

Listbox, Autocomplete, Combobox, Table and Data Grid no longer dispatch "loadmore" twice when what loads fills the view. They checked before the new items were laid out, so each scroll to the end loaded two pages, and a listener that loaded from a cache could freeze the page.
