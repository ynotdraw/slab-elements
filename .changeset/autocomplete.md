---
'slab-elements': minor
---

Adds Autocomplete, `<slab-autocomplete>`: a search input over a Listbox that stays in view, filtering its Options as the user types, for a labels picker in a Popover or a list of filters in a panel. It's Listbox with an input, so it selects one Option or, with `multiple`, any number, submits with its form, and takes `required`, Option Groups, `virtual` and "loadmore" as Listbox does. What's typed only filters, and never becomes the value.

Focus stays in the input, a combobox whose listbox is always shown. The Up and Down arrows move the active Option and Enter selects it, while Space, Home, End and the rest stay the input's. Escape empties the input. Replace `filter` to match on more than an Option's text, or listen for "search" and read `query` to fetch Options as the user types. What's slotted into `empty` shows when nothing matches.
