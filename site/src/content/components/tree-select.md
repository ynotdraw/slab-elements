---
title: Tree Select
group: Selection
element: '[role=combobox] + [role=tree]'
apg:
  name: 'Select-Only Combobox'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/'
tags: [slab-tree-select, slab-tree-item]
summary: 'A button that opens a Tree to pick one or more of its Tree Items from, for choices that nest. It submits like a `<select>` does.'
example: |
  <slab-styled-tree-select label="Pour" placeholder="Pick a pour" value="garage">
    <slab-styled-tree-item>
      Foundation
      <slab-styled-tree-item value="footings">Footings</slab-styled-tree-item>
      <slab-styled-tree-item value="house">House slab</slab-styled-tree-item>
      <slab-styled-tree-item value="garage">Garage slab</slab-styled-tree-item>
    </slab-styled-tree-item>
    <slab-styled-tree-item>
      Flatwork
      <slab-styled-tree-item value="driveway">Driveway</slab-styled-tree-item>
      <slab-styled-tree-item value="patio">Patio</slab-styled-tree-item>
      <slab-styled-tree-item value="steps" disabled>Front steps</slab-styled-tree-item>
    </slab-styled-tree-item>
  </slab-styled-tree-select>
usage: |
  <slab-tree-select label="Category" name="category" placeholder="Choose one">
    <slab-tree-item>
      Clothing
      <slab-tree-item value="shirts">Shirts</slab-tree-item>
      <slab-tree-item value="shoes">Shoes</slab-tree-item>
    </slab-tree-item>
    <slab-tree-item value="books">Books</slab-tree-item>
  </slab-tree-select>
---

It's a [Select](../select/) whose popup is a [Tree](../tree/), and it uses the same Tree Items. Each submits its `value`, which is its label or its text when it has none, as an Option's is.

`show()`, `hide()` and `toggle()` open and close it from code, as `open` does. `showPicker()` opens it too, but like a native select's, it only works from a user gesture, such as a click, and throws while it's disabled.

## Branches and leaves

Only Tree Items without children can be selected. One with children is a branch: a click, Enter or Space expands or collapses it, and it's never part of `value`. So in the example above, "Foundation" opens to show its slabs, and "Garage slab" is what's picked.

It opens on the first selected Tree Item, with its parents expanded so it can be seen. `value` and `values` select Tree Items at any depth, whether or not they can be seen.

## Loading children

Children can load when their parent expands, as in a Tree: make the parent `expandable`, add its children on its "toggle", and set its `busy` while they load. See [Loading children](../tree/#loading-children) on Tree's page.

A `value` set before its Tree Item exists selects it once it's added, until the user selects something else, so a saved value can be shown before the children that hold it have loaded.

A Tree Item's "toggle" bubbles, so it reaches a listener on the Tree Select too. The Tree Select's own "toggle", as it opens and closes, is the one whose `target` is the Tree Select.

## Long trees

For thousands of Tree Items, set `virtual`, and give `::part(tree)` a block size so it scrolls, as for a [Tree](../tree/#long-trees).

## Keyboard

| Key                              | What it does                                                                                        |
| -------------------------------- | --------------------------------------------------------------------------------------------------- |
| Enter, Space, Up, Down, Alt+Down | Closed, opens it.                                                                                   |
| Home, End                        | Closed, opens it on the first or last Tree Item.                                                    |
| A character                      | Opens it on the next Tree Item whose label starts with what's typed.                                |
| Enter, Space                     | Open, selects the active Tree Item and closes, or toggles it and stays open when `multiple` is set. |
| Enter, Space on a branch         | Open, expands or collapses it.                                                                      |
| Tab, Alt+Up                      | Open, selects the active Tree Item and closes. Alt+Up keeps focus where it is.                      |
| Escape                           | Open, closes without selecting.                                                                     |

Once it's open, the rest of the keys are [Tree](../tree/)'s: Up and Down move, Right expands, Left collapses, and `*` expands every branch at the active one's level.
