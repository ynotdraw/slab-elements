---
'slab-elements': minor
---

Adds Tree Select, `<slab-tree-select>`: a Select whose popup is a Tree, for choices that nest, such as a category, a folder or a place. It uses Tree's Tree Items, and only those without children can be selected: one with children expands or collapses when it's clicked or chosen. It opens on the first selected Tree Item with its parents expanded, and submits, resets, restores and validates the way a native `<select>` does, with `multiple`, `required`, `placeholder`, `show()`, `hide()`, `toggle()` and `showPicker()` as on Select. A `value` set before its Tree Item exists, such as a child that loads when its parent expands, selects it once it's added.

Tree Items have a `value`, their label or text when it isn't set, which a Tree Select submits.
