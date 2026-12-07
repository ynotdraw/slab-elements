---
title: Tree
group: Navigation
element: '[role=tree]'
tags: [slab-tree, slab-tree-item]
summary: 'A nested list of items that expand and collapse, to pick one or more from.'
example: |
  <slab-styled-tree label="Site plan" reorderable>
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

## Moving Tree Items

Set `reorderable` and the user can move Tree Items, as in the example above. Drag one by its label and drop it on another: on the top quarter of its label to go before it, on the bottom quarter to go after it, and on the middle to go inside it, as its last child. A Tree Item can't go inside itself, its own children or a disabled one. Escape puts a dragged Tree Item back. Touch doesn't drag, so a tree can still be scrolled by touch, and every move can be made with the keyboard.

With the keyboard, hold Control or Command and Shift, and press Up or Down to move the active Tree Item past its sibling, Right to move it into the sibling above it, and Left to move it out of its parent, after it. Left and Right are swapped when text runs right to left. Moving into a collapsed Tree Item expands it, so the moved one can still be seen. The tree is described with these keys while it's `reorderable`, from `instructions-label`, and screenreaders hear where a Tree Item lands, such as "Roof moved to position 1 of 2 in Framing", from `movedLabel`, which takes its label, its parent's label or `null` at the top, its position from 1 and the number of its siblings.

Tree moves the Tree Item in the DOM itself, and the Tree Item dispatches "move", which bubbles. Read where it is now from its `parentElement` and its place among its siblings. In a framework that renders the tree from data, update the data on "move" and key each Tree Item, so the framework's tree and the DOM agree.

While a Tree Item is dragged, it has `:state(grabbed)`, and the one it would land by has `:state(drop-before)`, `:state(drop-after)` or `:state(drop-inside)`, for showing where.

```html
<slab-tree label="Files" reorderable>
  <slab-tree-item expanded>
    src
    <slab-tree-item>index.ts</slab-tree-item>
  </slab-tree-item>
  <slab-tree-item>README.md</slab-tree-item>
</slab-tree>

<script type="module">
  document.querySelector('slab-tree').addEventListener('move', (event) => {
    const item = event.target;
    const parent = item.parentElement;

    save({ id: item.id, parent: parent.id, index: parent.items.indexOf(item) });
  });
</script>
```

## Loading children

To load a Tree Item's children when it's expanded, make it `expandable`. It's shown as having children before it has any, so it has `aria-expanded` and `:state(parent)`, and the keys and clicks expand it. Each Tree Item dispatches "toggle" as it expands or collapses, a `ToggleEvent` like a native `<details>` element's that bubbles to the Tree. Set `busy` while you load, then add the children and unset it. While it's busy, the Tree Item is `aria-busy`, and what's in its `loading` slot shows where its children go, through `::part(loading)`, hidden from the accessibility tree. When it turns out to have no children, remove `expandable`.

```html
<slab-tree label="Files">
  <slab-tree-item id="src" expandable>
    src
    <span slot="loading">Loading…</span>
  </slab-tree-item>
</slab-tree>

<script type="module">
  document
    .querySelector('slab-tree')
    .addEventListener('toggle', async (event) => {
      const item = event.target;

      if (
        event.newState !== 'open' ||
        !item.expandable ||
        item.items.length > 0 ||
        item.busy
      ) {
        return;
      }

      item.busy = true;

      const files = await fetchFiles(item.id);

      item.append(
        ...files.map((file) => {
          const child = document.createElement('slab-tree-item');
          child.textContent = file.name;
          child.expandable = file.isFolder;
          return child;
        }),
      );

      item.expandable = files.length > 0;
      item.busy = false;
    });
</script>
```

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

| Key                                        | What it does                                                                       |
| ------------------------------------------ | ---------------------------------------------------------------------------------- |
| Up, Down                                   | Moves through the Tree Items that can be seen, skipping disabled ones.             |
| Home, End                                  | Moves to the first or last Tree Item.                                              |
| Right                                      | Expands a collapsed Tree Item, or moves to the first child of an expanded one.     |
| Left                                       | Collapses an expanded Tree Item, or moves to the parent of one that isn't.         |
| *                                          | Expands every Tree Item with children, or `expandable`, at the active one's level. |
| A character                                | Moves to the next Tree Item whose label starts with what's typed.                  |
| Enter, Space                               | Selects the active Tree Item, or toggles it when `multiple` is set.                |
| Control or Command with Shift and Up, Down | Moves the active Tree Item past its sibling, when `reorderable`.                   |
| Control or Command with Shift and Right    | Moves the active Tree Item into the sibling above it, when `reorderable`.          |
| Control or Command with Shift and Left     | Moves the active Tree Item out of its parent, when `reorderable`.                  |

With `multiple`, Shift with Up or Down moves and toggles, Shift with Space
selects from the last selected Tree Item to the active one, Control or
Command with Shift and Home or End selects from the active one to the first
or last, and Control or Command with A selects every one, or none.
