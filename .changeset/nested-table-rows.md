---
'slab-elements': minor
---

Table and Data Grid rows can nest, like the folders and files of a file browser. Give a body row that's in another a `level`, 2 for a child of a top-level row and so on, and keep the rows flat in the markup, each parent followed by its children. A row with children gets a toggle button at the start of its row header, or its first Cell, and its children are hidden until it's `expanded`. Rows dispatch "toggle", a `ToggleEvent`, as they expand and collapse. Make a row `expandable` to give it a toggle button before its children are loaded, add them on "toggle", and set `busy` on it while they load, as on a Tree Item.

A Data Grid whose rows nest is a treegrid: its rows have `aria-level`, `aria-posinset`, `aria-setsize` and `aria-expanded`, and Right and Left on a row header expand and collapse its row, or move to its parent. Name the toggle button with `toggle-label`, slot an icon into a Cell's `toggle-icon`, and style `::part(indent)`, `::part(toggle)` and `::part(toggle-placeholder)`, plus rows on `:state(parent)`, `:state(expanded)` and `:state(busy)`.
