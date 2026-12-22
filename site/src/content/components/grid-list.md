---
title: Grid List
group: Data
element: '[role=grid] + rows'
apg:
  name: 'Grid'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/grid/'
tags: [slab-grid-list, slab-grid-list-item]
summary: 'A list of rows that can hold their own buttons, links and checkboxes, moved through with the arrow keys and optionally selected.'
example: |
  <slab-styled-grid-list label="Pour tickets" multiple reorderable>
    <slab-styled-grid-list-item label="Driveway" selected>
      <span>Driveway, 12 yards</span>
      <a href="#driveway">Ticket</a>
      <slab-styled-copy-button label="Copy number" value="T-4817"></slab-styled-copy-button>
    </slab-styled-grid-list-item>
    <slab-styled-grid-list-item label="Garage">
      <span>Garage, 18 yards</span>
      <a href="#garage">Ticket</a>
      <slab-styled-copy-button label="Copy number" value="T-4790"></slab-styled-copy-button>
    </slab-styled-grid-list-item>
    <slab-styled-grid-list-item label="Patio">
      <span>Patio, 8 yards</span>
      <a href="#patio">Ticket</a>
      <slab-styled-copy-button label="Copy number" value="T-4822"></slab-styled-copy-button>
    </slab-styled-grid-list-item>
    <slab-styled-grid-list-item disabled label="Walkway">
      <span>Walkway, not poured yet</span>
    </slab-styled-grid-list-item>
  </slab-styled-grid-list>
usage: |
  <slab-grid-list label="Files" multiple>
    <slab-grid-list-item label="plan.pdf">
      plan.pdf
      <button type="button">Share</button>
      <a href="/files/plan.pdf">Download</a>
    </slab-grid-list-item>
    <slab-grid-list-item label="site.jpg">
      site.jpg
      <button type="button">Share</button>
      <a href="/files/site.jpg">Download</a>
    </slab-grid-list-item>
  </slab-grid-list>
---

Use a Grid List where each item in a list has controls of its own, such as a row of files, each with Share and Download. A Listbox's Options can't hold controls, and a plain list of them puts every control in the Tab order. A Grid List is reached by Tab once, and the arrow keys move between rows and between the controls in a row, as in React Aria's GridList and the APG's grid.

Each row takes the controls in it out of the Tab order with `tabindex="-1"`, Slab's own Checkbox and Copy Button included, so Tab leaves the Grid List rather than stopping at each. Give each row a `label` when it holds controls, so a screenreader reads "plan.pdf" rather than "plan.pdf Share Download".

Rows aren't selected unless `selectable` is set, or `multiple`, which allows more than one and needs no `selectable`. Then a click on a row, but not on a control in it, selects it, and Grid List dispatches "change". A design can draw a check box on `:state(selectable)` and fill it on `:state(selected)`, as the styled one does. It's only shown, since the row is what's selected and what a screenreader says is selected.

## Long lists

For thousands of rows, set `virtual`. Only the rows in or near view are laid out, and spacers take the room of the rest, so the scrollbar is the size it would be with all of them. The rows are still all there, so the keys, typeahead and selection reach every one, and the grid scrolls to whichever row is focused. The row Tab reaches is kept even when it's scrolled away from, so Tab still comes back to it. The grid gets `aria-rowcount` and each row `aria-rowindex`, so a screenreader still says "row 4 of 5,000".

Give `::part(grid)` a block size so it scrolls. Rows are taken to be the same height as each other, which is measured from the ones on screen.

```html
<style>
  slab-grid-list::part(grid) {
    block-size: 20rem;
  }
</style>

<slab-grid-list label="Files" virtual>
  <slab-grid-list-item label="plan.pdf">
    plan.pdf
    <button type="button">Share</button>
  </slab-grid-list-item>
  <!-- And thousands more -->
</slab-grid-list>
```

## Moving rows

Set `reorderable` and the user can move rows, as in the example above. Drag a row by anywhere but a control in it and drop it on another: on its top half to go before it, and on its bottom half to go after it. Escape puts a dragged row back. A touch drags a row once it's pressed and held for half a second, so a swipe still scrolls, and every move can be made with the keyboard: hold Control or Command and Shift, and press Up or Down to move the focused row past the one beside it.

The grid is described with these keys while it's `reorderable`, from `instructions-label`, and screenreaders hear where a row lands, such as "Driveway moved to position 2 of 3", from `movedLabel`, which takes the row's text, its position from 1 and the number of rows. Word them with `reorderInstructions` and `reorderMoved` in `registerStrings()`.

Grid List moves the row in the DOM itself, and the row dispatches "move", which bubbles. Read where it is now from its place among its siblings. In a framework that renders the rows from data, update the data on "move" and key each row, so the framework's list and the DOM agree.

While a row is dragged, it has `:state(grabbed)`, and the one it would land by has `:state(drop-before)` or `:state(drop-after)`, for showing where.

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
export function PourOrder() {
  function onMove(event) {
    const item = event.target;
    const siblings = [...item.parentElement.children].filter((child) =>
      child.matches('slab-grid-list-item'),
    );

    save({ id: item.id, index: siblings.indexOf(item) });
  }

  return (
    <slab-grid-list label="Pour order" onmove={onMove} reorderable>
      <slab-grid-list-item id="footings">Footings</slab-grid-list-item>
      <slab-grid-list-item id="slab">House slab</slab-grid-list-item>
      <slab-grid-list-item id="driveway">Driveway</slab-grid-list-item>
    </slab-grid-list>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
#onMove(event: Event) {
  const item = event.target as HTMLElementTagNameMap['slab-grid-list-item'];
  const siblings = [...(item.parentElement?.children ?? [])].filter((child) =>
    child.matches('slab-grid-list-item'),
  );

  save({ id: item.id, index: siblings.indexOf(item) });
}

render() {
  return html`
    <slab-grid-list label="Pour order" reorderable @move=${this.#onMove}>
      <slab-grid-list-item id="footings">Footings</slab-grid-list-item>
      <slab-grid-list-item id="slab">House slab</slab-grid-list-item>
      <slab-grid-list-item id="driveway">Driveway</slab-grid-list-item>
    </slab-grid-list>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
function onMove(event) {
  const item = event.target;
  const siblings = [...item.parentElement.children].filter((child) =>
    child.matches('slab-grid-list-item'),
  );

  save({ id: item.id, index: siblings.indexOf(item) });
}
</script>

<template>
  <slab-grid-list label="Pour order" reorderable @move="onMove">
    <slab-grid-list-item id="footings">Footings</slab-grid-list-item>
    <slab-grid-list-item id="slab">House slab</slab-grid-list-item>
    <slab-grid-list-item id="driveway">Driveway</slab-grid-list-item>
  </slab-grid-list>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  function onmove(event) {
    const item = event.target;
    const siblings = [...item.parentElement.children].filter((child) =>
      child.matches('slab-grid-list-item'),
    );

    save({ id: item.id, index: siblings.indexOf(item) });
  }
</script>

<slab-grid-list label="Pour order" {onmove} reorderable>
  <slab-grid-list-item id="footings">Footings</slab-grid-list-item>
  <slab-grid-list-item id="slab">House slab</slab-grid-list-item>
  <slab-grid-list-item id="driveway">Driveway</slab-grid-list-item>
</slab-grid-list>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import { on } from '@ember/modifier';

function onMove(event) {
  const item = event.target;
  const siblings = [...item.parentElement.children].filter((child) =>
    child.matches('slab-grid-list-item'),
  );

  save({ id: item.id, index: siblings.indexOf(item) });
}

<template>
  <slab-grid-list label="Pour order" reorderable {{on "move" onMove}}>
    <slab-grid-list-item id="footings">Footings</slab-grid-list-item>
    <slab-grid-list-item id="slab">House slab</slab-grid-list-item>
    <slab-grid-list-item id="driveway">Driveway</slab-grid-list-item>
  </slab-grid-list>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-grid-list label="Pour order" reorderable>
  <slab-grid-list-item id="footings">Footings</slab-grid-list-item>
  <slab-grid-list-item id="slab">House slab</slab-grid-list-item>
  <slab-grid-list-item id="driveway">Driveway</slab-grid-list-item>
</slab-grid-list>

<script type="module">
  document.querySelector('slab-grid-list').addEventListener('move', (event) => {
    const item = event.target;
    const siblings = [...item.parentElement.children].filter((child) =>
      child.matches('slab-grid-list-item'),
    );

    save({ id: item.id, index: siblings.indexOf(item) });
  });
</script>
```

</slab-tabs-panel>
</slab-tabs>

## Keyboard

| Key                                        | What it does                                                                               |
| ------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Tab                                        | Reaches the row focus was last in, or else the first selected or first row, then leaves.   |
| Down, Up                                   | Moves to the next or previous row, skipping disabled ones, from a row or a control in one. |
| Home, End                                  | Moves to the first or last row.                                                            |
| Right, Left                                | Moves from a row to each of its controls and back to the row. Swapped right to left.       |
| Escape                                     | Moves from a control back to its row.                                                      |
| A character                                | Moves to the next row whose text starts with what's typed.                                 |
| Enter, Space                               | Selects the row, or toggles it when `multiple`. Does nothing unless rows are selectable.   |
| Control or Command with Shift and Down, Up | Moves the focused row past the next or previous one, when `reorderable`.                   |

A control that edits text, such as a text `<input>`, keeps its arrow keys,
Home and End, so Escape is the way back to its row. With `multiple`, Shift
with Up or Down moves and toggles, Shift with Space selects from the last
selected row to the focused one, Control or Command with Shift and Home or
End selects from the focused row to the first or last, and Control or
Command with A selects every row, or none.
