---
title: Color Swatch Picker
group: Form
element: '[role=listbox]'
apg:
  name: 'Listbox'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/listbox/'
tags: [slab-color-swatch-picker]
summary: 'Swatches to pick a color from, on their own or as one of the parts of a color picker of your own.'
example: |
  <slab-styled-color-swatch-picker label="Grout" value="#6b6b6b" swatches="#f4f1ea #c2b280 #8a5a3c #6b6b6b #3f4a3c #1f1f1f"></slab-styled-color-swatch-picker>
usage: |
  <slab-color-swatch-picker label="Fill" name="fill" swatches="#ff0000 #00ff00 #0000ff"></slab-color-swatch-picker>
---

Color Swatch Picker is [Color Picker](../color-picker/)'s swatches on their own, for when a few colors are enough, or beside the other parts of a picker of your own, as [Color Area](../color-area/#make-a-color-picker-of-your-own) shows. `swatches` is a space-separated list of colors, and ones that aren't colors are left out. Its `value` is a hex code, and the swatch that's `value` is selected. A color that isn't one of them selects none, and is still its `value`, so a picker's other parts can hand it any color.

The swatches are a listbox named by `label`, and each swatch an option named by its hex code. Selection follows focus, so the arrow keys pick as they go, and Tab lands on the selected swatch, or the first. Each swatch sets `--color-swatch-picker-swatch` to its color, and its background is that color. Style it through `::part(swatch)` and the selected one through `::part(selected)`. The form gets `value` under `name`.

## Keyboard

| Key                   | What it does                                         |
| --------------------- | ---------------------------------------------------- |
| Left, Down, Right, Up | Moves to the previous or next swatch and selects it. |
| Home, End             | Moves to the first or last swatch and selects it.    |
