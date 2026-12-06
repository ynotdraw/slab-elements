---
title: Tree
group: Navigation
element: '[role=tree]'
tags: [slab-tree, slab-tree-item]
summary: 'A nested list of items that expand and collapse, to pick one or more from.'
example: |
  <slab-styled-tree label="Site plan">
    <slab-styled-tree-item expanded>
      Foundation
      <slab-styled-tree-item>Footings</slab-styled-tree-item>
      <slab-styled-tree-item selected>House slab</slab-styled-tree-item>
      <slab-styled-tree-item>Garage slab</slab-styled-tree-item>
    </slab-styled-tree-item>
    <slab-styled-tree-item>
      Framing
      <slab-styled-tree-item>Walls</slab-styled-tree-item>
      <slab-styled-tree-item>Roof</slab-styled-tree-item>
    </slab-styled-tree-item>
    <slab-styled-tree-item disabled>Driveway, next spring</slab-styled-tree-item>
  </slab-styled-tree>
usage: |
  <slab-tree label="Files">
    <slab-tree-item expanded>
      src
      <slab-tree-item>index.ts</slab-tree-item>
    </slab-tree-item>
    <slab-tree-item>README.md</slab-tree-item>
  </slab-tree>
---

## Long trees

For thousands of Tree Items, set `virtual`. Only the Tree Items in or near view are laid out, and spacers take the room of the rest, so the scrollbar is the size it would be with all of them. A Tree Item whose children are in view is laid out without its label, since they're inside it. The Tree Items are still all there, so the keys, typeahead and selection reach every one, and the tree scrolls to whichever becomes active. Each Tree Item that's rendered gets `aria-posinset` and `aria-setsize`, counted among its siblings, so a screenreader still says "4 of 5,000".

Give `::part(tree)` a block size so it scrolls. Tree Items are taken to be the same height as each other, which is measured from the ones on screen, so give the space between them to `::part(label)` rather than to `::part(group)`, which shouldn't add height of its own.

```html
<style>
  slab-tree::part(tree) {
    block-size: 20rem;
  }
</style>

<slab-tree label="Files" virtual>
  <slab-tree-item expanded>
    src
    <slab-tree-item>index.ts</slab-tree-item>
    <!-- And thousands more -->
  </slab-tree-item>
</slab-tree>
```

## Keyboard

| Key          | What it does                                                                   |
| ------------ | ------------------------------------------------------------------------------ |
| Up, Down     | Moves through the Tree Items that can be seen, skipping disabled ones.         |
| Home, End    | Moves to the first or last Tree Item.                                          |
| Right        | Expands a collapsed Tree Item, or moves to the first child of an expanded one. |
| Left         | Collapses an expanded Tree Item, or moves to the parent of one that isn't.     |
| *            | Expands every Tree Item with children at the active one's level.               |
| A character  | Moves to the next Tree Item whose label starts with what's typed.              |
| Enter, Space | Selects the active Tree Item, or toggles it when `multiple` is set.            |

With `multiple`, Shift with Up or Down moves and toggles, Shift with Space
selects from the last selected Tree Item to the active one, Control or
Command with Shift and Home or End selects from the active one to the first
or last, and Control or Command with A selects every one, or none.
