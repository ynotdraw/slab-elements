---
'slab-elements': patch
---

Listbox, Autocomplete, Combobox, Table and Data Grid no longer dispatch "loadmore" over and over when there's nothing more to load. If your listener sets `busy`, adds nothing and unsets `busy`, they now wait until the end is scrolled away from and back to before asking again. They still ask again right away when you added items that didn't fill the view.
