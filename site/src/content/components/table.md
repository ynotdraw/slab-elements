---
title: Table
group: Data
element: '[role=table] + rowgroups, rows and cells'
apg:
  name: 'Table'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/table/'
tags:
  [
    slab-table,
    slab-table-head,
    slab-table-body,
    slab-table-foot,
    slab-table-row,
    slab-table-column-header,
    slab-table-cell,
  ]
summary: 'Rows and columns, laid out and announced like a native table, that components can render into. Column headers can be buttons that sort, and rows can be selected.'
example: |
  <slab-styled-table aria-label="Pours" multiple>
    <slab-styled-table-head>
      <slab-styled-table-row>
        <slab-styled-table-column-header resizable sortable sort="ascending">Slab</slab-styled-table-column-header>
        <slab-styled-table-column-header resizable sortable>Yards</slab-styled-table-column-header>
        <slab-styled-table-column-header sortable>Poured</slab-styled-table-column-header>
      </slab-styled-table-row>
    </slab-styled-table-head>
    <slab-styled-table-body>
      <slab-styled-table-row>
        <slab-styled-table-cell row-header>Driveway</slab-styled-table-cell>
        <slab-styled-table-cell>12</slab-styled-table-cell>
        <slab-styled-table-cell>2026-09-14</slab-styled-table-cell>
      </slab-styled-table-row>
      <slab-styled-table-row selected>
        <slab-styled-table-cell row-header>Garage</slab-styled-table-cell>
        <slab-styled-table-cell>18</slab-styled-table-cell>
        <slab-styled-table-cell>2026-08-30</slab-styled-table-cell>
      </slab-styled-table-row>
      <slab-styled-table-row>
        <slab-styled-table-cell row-header>Patio</slab-styled-table-cell>
        <slab-styled-table-cell>8</slab-styled-table-cell>
        <slab-styled-table-cell>2026-10-02</slab-styled-table-cell>
      </slab-styled-table-row>
    </slab-styled-table-body>
    <slab-styled-table-foot>
      <slab-styled-table-row>
        <slab-styled-table-cell row-header>Total</slab-styled-table-cell>
        <slab-styled-table-cell>38</slab-styled-table-cell>
        <slab-styled-table-cell></slab-styled-table-cell>
      </slab-styled-table-row>
    </slab-styled-table-foot>
  </slab-styled-table>
usage: |
  <h2 id="caption">Pours</h2>

  <slab-table aria-labelledby="caption">
    <slab-table-head>
      <slab-table-row>
        <slab-table-column-header sortable sort="ascending">Slab</slab-table-column-header>
        <slab-table-column-header sortable>Yards</slab-table-column-header>
      </slab-table-row>
    </slab-table-head>
    <slab-table-body>
      <slab-table-row>
        <slab-table-cell row-header>Driveway</slab-table-cell>
        <slab-table-cell>12</slab-table-cell>
      </slab-table-row>
      <slab-table-row>
        <slab-table-cell row-header>Patio</slab-table-cell>
        <slab-table-cell>8</slab-table-cell>
      </slab-table-row>
    </slab-table-body>
  </slab-table>
---

A native `<table>` can only hold its own elements, so a component that renders a row or a cell can't go in one. Table and its parts can. Each is laid out as the element it stands for, `display: table-row` for a Table Row and so on, so columns size to fit their content and line up across the head, body and foot, and each has that element's role. Table Head goes first and Table Foot last, wherever they are in the markup.

Name the Table as you would a native one, with `aria-labelledby` pointing at a heading or caption near it, or with `aria-label`. Give the Cell that says what a row is about, such as a name, `row-header`, and it becomes the row's header, like a `<th scope="row">`, so a screenreader moving down a column reads each Cell with it.

A `sortable` Column Header is a `<button>`. Clicking it sorts its column ascending, or descending when it's already ascending, sets `sort`, and dispatches "sort" from the Column Header. Every other Column Header in its Table goes back to `sort="none"` first, so only one column is sorted, and only it has `aria-sort`. Screenreaders are told how it's sorted, "Sorted by Yards, descending", which you can word with `sortedLabel` or `tableSorted` in `registerStrings()`. Put an arrow in its `sort-indicator` slot, or draw one on `:state(ascending)` and `:state(descending)`.

Sorting the rows is yours, since Table doesn't move them: on "sort", put the Table Body's rows in the order the Column Header's `sort` says, as the example above does, or sort your data and let your framework render it. Set `sort` yourself for a Table that starts out sorted.

It's a table, not a grid. It's read, not moved through with the arrow keys, and only a sortable Column Header's button, a selectable Table's check boxes and what you put in a Cell take focus. For a grid, moved through a cell at a time with the arrow keys, use [Data Grid](/components/data-grid/), which is built from the same parts. Cells can't span columns or rows.

## Selecting rows

Rows aren't selected unless the Table is `selectable`, or `multiple`, which allows more than one and needs no `selectable`, as in Grid List. Then each body row starts with a native check box, named "Select" and the text of its row header, so a screenreader hears "Select Garage" rather than a column of "checkbox, not checked". Checking one sets the row's `selected`, gives it `aria-selected="true"`, and dispatches "change" from the Table. Without `multiple`, checking one unchecks the rest.

With `multiple`, the head row starts with a check box that selects every enabled row, or none when they all are. It's mixed while only some are. Shift with a click on a check box selects every row from the one last checked. A `disabled` row's check box is disabled, and selecting every row leaves it as it is. The foot row starts with an empty Cell, so the columns line up.

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
export function Pours() {
  function onChange(event) {
    console.log(event.target.selectedRows); // The selected body rows, in order.
  }

  return (
    <slab-table aria-label="Pours" multiple onchange={onChange}>
      <slab-table-head>…</slab-table-head>
      <slab-table-body>
        <slab-table-row selected>…</slab-table-row>
        <slab-table-row>…</slab-table-row>
        <slab-table-row disabled>…</slab-table-row>
      </slab-table-body>
    </slab-table>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
#onChange(event: Event) {
  const table = event.target as HTMLElementTagNameMap['slab-table'];

  console.log(table.selectedRows); // The selected body rows, in order.
}

render() {
  return html`
    <slab-table aria-label="Pours" multiple @change=${this.#onChange}>
      <slab-table-head>…</slab-table-head>
      <slab-table-body>
        <slab-table-row selected>…</slab-table-row>
        <slab-table-row>…</slab-table-row>
        <slab-table-row disabled>…</slab-table-row>
      </slab-table-body>
    </slab-table>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
function onChange(event) {
  console.log(event.target.selectedRows); // The selected body rows, in order.
}
</script>

<template>
  <slab-table aria-label="Pours" multiple @change="onChange">
    <slab-table-head>…</slab-table-head>
    <slab-table-body>
      <slab-table-row selected>…</slab-table-row>
      <slab-table-row>…</slab-table-row>
      <slab-table-row disabled>…</slab-table-row>
    </slab-table-body>
  </slab-table>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  function onchange(event) {
    console.log(event.target.selectedRows); // The selected body rows, in order.
  }
</script>

<slab-table aria-label="Pours" multiple {onchange}>
  <slab-table-head>…</slab-table-head>
  <slab-table-body>
    <slab-table-row selected>…</slab-table-row>
    <slab-table-row>…</slab-table-row>
    <slab-table-row disabled>…</slab-table-row>
  </slab-table-body>
</slab-table>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import { on } from '@ember/modifier';

function onChange(event) {
  console.log(event.target.selectedRows); // The selected body rows, in order.
}

<template>
  <slab-table aria-label="Pours" multiple {{on "change" onChange}}>
    <slab-table-head>…</slab-table-head>
    <slab-table-body>
      <slab-table-row selected>…</slab-table-row>
      <slab-table-row>…</slab-table-row>
      <slab-table-row disabled>…</slab-table-row>
    </slab-table-body>
  </slab-table>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-table aria-label="Pours" multiple>
  <slab-table-head>…</slab-table-head>
  <slab-table-body>
    <slab-table-row selected>…</slab-table-row>
    <slab-table-row>…</slab-table-row>
    <slab-table-row disabled>…</slab-table-row>
  </slab-table-body>
</slab-table>
```

```js
const table = document.querySelector('slab-table');

table.addEventListener('change', () => {
  console.log(table.selectedRows); // The selected body rows, in order.
});
```

</slab-tabs-panel>

</slab-tabs>

As on an Option, a row's `selected` attribute is how it starts, and its `selected` property is how it is now. Setting the property selects the row without dispatching "change". Style the check boxes through `::part(checkbox)` and `::part(selection-cell)`, and a selected row on `:state(selected)`. Word the check boxes' names with `select-all-label`, `selectRowLabel`, or `tableSelectAll` and `tableSelectRow` in `registerStrings()`. A `selectable` Table that isn't `multiple` has no select-all check box, so its head row's first Column Header is named "Selection" for screenreaders, which `selection-label` or `tableSelection` words.

## Loading more

To load rows as they're scrolled to, listen for "loadmore". Table dispatches it as its end nears the user's view, whatever scrolls: the page, a container around the Table, or the Table itself while it's `virtual`. Set `busy` while you load, then add the rows and unset it. While it's busy, the Table is `aria-busy`, so screenreaders wait for the rows, what's in the `loading` slot shows below the rows across the Table's full width, and "loadmore" isn't dispatched. If the end is still in view once it isn't busy, it's dispatched again. When there's nothing more, add nothing and leave `busy` unset. [Data Grid](../data-grid/) does the same.

The `loading` slot is hidden from the accessibility tree, since a table may hold only rows. Style it through `::part(loading)` and the Table through `:state(busy)`.

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
import { useState } from 'react';

export function Pours() {
  const [busy, setBusy] = useState(false);
  const [pours, setPours] = useState([]);

  async function onLoadMore() {
    setBusy(true);
    const more = await fetchPours({ after: pours.length });
    setPours((pours) => [...pours, ...more]);
    setBusy(false);
  }

  return (
    <slab-table aria-label="Pours" busy={busy} onloadmore={onLoadMore}>
      <slab-table-head>…</slab-table-head>
      <slab-table-body>
        {pours.map((pour) => (
          <slab-table-row key={pour.id}>
            <slab-table-cell row-header>{pour.slab}</slab-table-cell>
            <slab-table-cell>{pour.yards}</slab-table-cell>
          </slab-table-row>
        ))}
      </slab-table-body>
      <span slot="loading">Loading…</span>
    </slab-table>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
@state()
private busy = false;

@state()
private pours: Pour[] = [];

async #onLoadMore() {
  this.busy = true;
  const more = await fetchPours({ after: this.pours.length });
  this.pours = [...this.pours, ...more];
  this.busy = false;
}

render() {
  return html`
    <slab-table
      aria-label="Pours"
      .busy=${this.busy}
      @loadmore=${this.#onLoadMore}
    >
      <slab-table-head>…</slab-table-head>
      <slab-table-body>
        ${this.pours.map(
          (pour) => html`
            <slab-table-row>
              <slab-table-cell row-header>${pour.slab}</slab-table-cell>
              <slab-table-cell>${pour.yards}</slab-table-cell>
            </slab-table-row>
          `,
        )}
      </slab-table-body>
      <span slot="loading">Loading…</span>
    </slab-table>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
import { ref } from 'vue';

const busy = ref(false);
const pours = ref([]);

async function onLoadMore() {
  busy.value = true;
  const more = await fetchPours({ after: pours.value.length });
  pours.value.push(...more);
  busy.value = false;
}
</script>

<template>
  <slab-table aria-label="Pours" :busy="busy" @loadmore="onLoadMore">
    <slab-table-head>…</slab-table-head>
    <slab-table-body>
      <slab-table-row v-for="pour in pours" :key="pour.id">
        <slab-table-cell row-header>{{ pour.slab }}</slab-table-cell>
        <slab-table-cell>{{ pour.yards }}</slab-table-cell>
      </slab-table-row>
    </slab-table-body>
    <span slot="loading">Loading…</span>
  </slab-table>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  let busy = $state(false);
  let pours = $state([]);

  async function onloadmore() {
    busy = true;
    const more = await fetchPours({ after: pours.length });
    pours.push(...more);
    busy = false;
  }
</script>

<slab-table aria-label="Pours" {busy} {onloadmore}>
  <slab-table-head>…</slab-table-head>
  <slab-table-body>
    {#each pours as pour (pour.id)}
      <slab-table-row>
        <slab-table-cell row-header>{pour.slab}</slab-table-cell>
        <slab-table-cell>{pour.yards}</slab-table-cell>
      </slab-table-row>
    {/each}
  </slab-table-body>
  <span slot="loading">Loading…</span>
</slab-table>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';

export class Pours extends Component {
  @tracked busy = false;
  @tracked pours = [];

  onLoadMore = async () => {
    this.busy = true;
    const more = await fetchPours({ after: this.pours.length });
    this.pours = [...this.pours, ...more];
    this.busy = false;
  };

  <template>
    <slab-table
      aria-label="Pours"
      busy={{this.busy}}
      {{on "loadmore" this.onLoadMore}}
    >
      <slab-table-head>…</slab-table-head>
      <slab-table-body>
        {{#each this.pours key="id" as |pour|}}
          <slab-table-row>
            <slab-table-cell row-header>{{pour.slab}}</slab-table-cell>
            <slab-table-cell>{{pour.yards}}</slab-table-cell>
          </slab-table-row>
        {{/each}}
      </slab-table-body>
      <span slot="loading">Loading…</span>
    </slab-table>
  </template>
}
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-table aria-label="Pours">
  <slab-table-head>…</slab-table-head>
  <slab-table-body>…</slab-table-body>
  <span slot="loading">Loading…</span>
</slab-table>

<script type="module">
  const table = document.querySelector('slab-table');
  const body = table.querySelector('slab-table-body');

  table.addEventListener('loadmore', async () => {
    table.busy = true;
    body.append(...(await fetchRows({ after: body.children.length })));
    table.busy = false;
  });
</script>
```

</slab-tabs-panel>

</slab-tabs>

## Resizing columns

A `resizable` Column Header ends with a resizer, on the line between its column and the next, that's dragged to make the column wider or narrower. It sets the Column Header's `width`, in pixels, and the column is laid out at it. `min-width`, 50 unless it's set, and `max-width` keep it in bounds. Set `width` yourself to start a column at a width, or to put back one the user chose before, on any Column Header, resizable or not.

The resizer holds a visually hidden range input, as React Aria's does, so it's in the Tab order and a screenreader reads it as a slider named "Resize" and the column's name, with the width in pixels as its value, "120 pixels". Left and Right make the column narrower and wider by 10 pixels, swapped when it's right to left, Up and Down do the same, and Home and End make it `min-width` and `max-width`. A screenreader on a phone adjusts it with a swipe up or down. Word its name and value with `resizeLabel` and `widthLabel`, or `tableResizeColumn` and `tableColumnWidth` in `registerStrings()`.

The Column Header dispatches "resize" as its width changes, and "resizeend" once the user lets go of the resizer or of a key, which is when to save the width. Setting `width` from code dispatches neither.

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
export function Pours() {
  function onResizeEnd(event) {
    localStorage.setItem(`width-${event.target.id}`, event.target.width);
  }

  return (
    <slab-table aria-label="Pours" onresizeend={onResizeEnd}>
      <slab-table-head>
        <slab-table-row>
          <slab-table-column-header resizable width={160} min-width={80}>
            Slab
          </slab-table-column-header>
          <slab-table-column-header resizable max-width={240}>
            Notes
          </slab-table-column-header>
        </slab-table-row>
      </slab-table-head>
      …
    </slab-table>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
#onResizeEnd(event: Event) {
  const header =
    event.target as HTMLElementTagNameMap['slab-table-column-header'];

  localStorage.setItem(`width-${header.id}`, String(header.width));
}

render() {
  return html`
    <slab-table aria-label="Pours" @resizeend=${this.#onResizeEnd}>
      <slab-table-head>
        <slab-table-row>
          <slab-table-column-header resizable width="160" min-width="80">
            Slab
          </slab-table-column-header>
          <slab-table-column-header resizable max-width="240">
            Notes
          </slab-table-column-header>
        </slab-table-row>
      </slab-table-head>
      …
    </slab-table>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
function onResizeEnd(event) {
  localStorage.setItem(`width-${event.target.id}`, event.target.width);
}
</script>

<template>
  <slab-table aria-label="Pours" @resizeend="onResizeEnd">
    <slab-table-head>
      <slab-table-row>
        <slab-table-column-header resizable :width="160" :min-width="80">
          Slab
        </slab-table-column-header>
        <slab-table-column-header resizable :max-width="240">
          Notes
        </slab-table-column-header>
      </slab-table-row>
    </slab-table-head>
    …
  </slab-table>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  function onresizeend(event) {
    localStorage.setItem(`width-${event.target.id}`, event.target.width);
  }
</script>

<slab-table aria-label="Pours" {onresizeend}>
  <slab-table-head>
    <slab-table-row>
      <slab-table-column-header resizable width={160} min-width={80}>
        Slab
      </slab-table-column-header>
      <slab-table-column-header resizable max-width={240}>
        Notes
      </slab-table-column-header>
    </slab-table-row>
  </slab-table-head>
  …
</slab-table>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import { on } from '@ember/modifier';

function onResizeEnd(event) {
  localStorage.setItem(`width-${event.target.id}`, event.target.width);
}

<template>
  <slab-table aria-label="Pours" {{on "resizeend" onResizeEnd}}>
    <slab-table-head>
      <slab-table-row>
        <slab-table-column-header resizable width="160" min-width="80">
          Slab
        </slab-table-column-header>
        <slab-table-column-header resizable max-width="240">
          Notes
        </slab-table-column-header>
      </slab-table-row>
    </slab-table-head>
    …
  </slab-table>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-table aria-label="Pours">
  <slab-table-head>
    <slab-table-row>
      <slab-table-column-header resizable width="160" min-width="80">
        Slab
      </slab-table-column-header>
      <slab-table-column-header resizable max-width="240">
        Notes
      </slab-table-column-header>
    </slab-table-row>
  </slab-table-head>
  …
</slab-table>
```

```js
const table = document.querySelector('slab-table');

table.addEventListener('resizeend', (event) => {
  localStorage.setItem(`width-${event.target.id}`, event.target.width);
});
```

</slab-tabs-panel>

</slab-tabs>

Columns are laid out as a native table's are, so a column can't be narrower than its longest word or than content that doesn't wrap, and one that's resized is still made wider when the Table has room to fill. The resizer's value is the width the column is actually laid out at. The resizer has no size of its own, so give `::part(resizer)` one, and a cursor such as `col-resize`. Style it while it's dragged on `:state(resizing)`, and show its focus with `::part(focus-visible)`, since its input is what's focused. A CSS width on a resizable Column Header wins over `width`, so leave its width to `width`.

A resizable Column Header names itself from its text with `aria-label`, so a screenreader doesn't read the resizer's value as part of the column's name. Give it an `aria-label` of your own, and it keeps yours.

## Moving rows

Set `reorderable` and each row starts with one more column. The [Data Grid's example](/components/data-grid/) shows it. In a body row it holds a handle, a `<button>` named "Reorder" and the row header's text, or the first Cell's when there's no row header. Drag the handle and drop the row on another in its Table Body: on its top half to go before it, and on its bottom half to go after it. Escape puts a dragged row back. Touch doesn't drag, so the page can still be scrolled by touch, and every move can be made with the keyboard: with focus anywhere in a body row, such as on its handle or its check box, hold Control or Command and Shift, and press Up or Down to move the row past the one beside it. A control that edits text keeps those keys. A disabled row's handle is disabled.

What goes in the handle is yours, such as a grip icon, through each row's `handle` slot, or draw one on `::part(handle)` as the styled Table does. The head row's column is named "Reorder", visually hidden, from `reorder-label`, and the foot row's is empty. Name the handles with `reorderRowLabel`, describe them with `instructions-label`, and word what screenreaders hear when a row lands, such as "Driveway moved to position 2 of 3", with `movedLabel`, or `tableReorder`, `tableReorderRow`, `tableReorderInstructions` and `reorderMoved` in `registerStrings()`.

Table moves the row in the DOM itself, and the row dispatches "move", which bubbles. Sorting puts the rows in an order of its own, so a `reorderable` Table rarely has `sortable` Column Headers. While a row is dragged, it has `:state(grabbed)`, and the one it would land by has `:state(drop-before)` or `:state(drop-after)`.

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
export function Pours() {
  function onMove(event) {
    const item = event.target;
    const siblings = [...item.parentElement.children].filter((child) =>
      child.matches('slab-table-row'),
    );

    save({ id: item.id, index: siblings.indexOf(item) });
  }

  return (
    <slab-table aria-label="Pours" onmove={onMove} reorderable>
      <slab-table-head>
        <slab-table-row>
          <slab-table-column-header>Slab</slab-table-column-header>
        </slab-table-row>
      </slab-table-head>
      <slab-table-body>
        <slab-table-row id="footings">
          <slab-table-cell>Footings</slab-table-cell>
        </slab-table-row>
        <slab-table-row id="driveway">
          <slab-table-cell>Driveway</slab-table-cell>
        </slab-table-row>
      </slab-table-body>
    </slab-table>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
#onMove(event: Event) {
  const item = event.target as HTMLElementTagNameMap['slab-table-row'];
  const siblings = [...(item.parentElement?.children ?? [])].filter((child) =>
    child.matches('slab-table-row'),
  );

  save({ id: item.id, index: siblings.indexOf(item) });
}

render() {
  return html`
    <slab-table aria-label="Pours" reorderable @move=${this.#onMove}>
      <slab-table-head>
        <slab-table-row>
          <slab-table-column-header>Slab</slab-table-column-header>
        </slab-table-row>
      </slab-table-head>
      <slab-table-body>
        <slab-table-row id="footings">
          <slab-table-cell>Footings</slab-table-cell>
        </slab-table-row>
        <slab-table-row id="driveway">
          <slab-table-cell>Driveway</slab-table-cell>
        </slab-table-row>
      </slab-table-body>
    </slab-table>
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
    child.matches('slab-table-row'),
  );

  save({ id: item.id, index: siblings.indexOf(item) });
}
</script>

<template>
  <slab-table aria-label="Pours" reorderable @move="onMove">
    <slab-table-head>
      <slab-table-row>
        <slab-table-column-header>Slab</slab-table-column-header>
      </slab-table-row>
    </slab-table-head>
    <slab-table-body>
      <slab-table-row id="footings">
        <slab-table-cell>Footings</slab-table-cell>
      </slab-table-row>
      <slab-table-row id="driveway">
        <slab-table-cell>Driveway</slab-table-cell>
      </slab-table-row>
    </slab-table-body>
  </slab-table>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  function onmove(event) {
    const item = event.target;
    const siblings = [...item.parentElement.children].filter((child) =>
      child.matches('slab-table-row'),
    );

    save({ id: item.id, index: siblings.indexOf(item) });
  }
</script>

<slab-table aria-label="Pours" {onmove} reorderable>
  <slab-table-head>
    <slab-table-row>
      <slab-table-column-header>Slab</slab-table-column-header>
    </slab-table-row>
  </slab-table-head>
  <slab-table-body>
    <slab-table-row id="footings">
      <slab-table-cell>Footings</slab-table-cell>
    </slab-table-row>
    <slab-table-row id="driveway">
      <slab-table-cell>Driveway</slab-table-cell>
    </slab-table-row>
  </slab-table-body>
</slab-table>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import { on } from '@ember/modifier';

function onMove(event) {
  const item = event.target;
  const siblings = [...item.parentElement.children].filter((child) =>
    child.matches('slab-table-row'),
  );

  save({ id: item.id, index: siblings.indexOf(item) });
}

<template>
  <slab-table aria-label="Pours" reorderable {{on "move" onMove}}>
    <slab-table-head>
      <slab-table-row>
        <slab-table-column-header>Slab</slab-table-column-header>
      </slab-table-row>
    </slab-table-head>
    <slab-table-body>
      <slab-table-row id="footings">
        <slab-table-cell>Footings</slab-table-cell>
      </slab-table-row>
      <slab-table-row id="driveway">
        <slab-table-cell>Driveway</slab-table-cell>
      </slab-table-row>
    </slab-table-body>
  </slab-table>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-table aria-label="Pours" reorderable>
  <slab-table-head>
    <slab-table-row>
      <slab-table-column-header>Slab</slab-table-column-header>
    </slab-table-row>
  </slab-table-head>
  <slab-table-body>
    <slab-table-row id="footings">
      <slab-table-cell>Footings</slab-table-cell>
    </slab-table-row>
    <slab-table-row id="driveway">
      <slab-table-cell>Driveway</slab-table-cell>
    </slab-table-row>
  </slab-table-body>
</slab-table>

<script type="module">
  document.querySelector('slab-table').addEventListener('move', (event) => {
    const item = event.target;
    const siblings = [...item.parentElement.children].filter((child) =>
      child.matches('slab-table-row'),
    );

    save({ id: item.id, index: siblings.indexOf(item) });
  });
</script>
```

</slab-tabs-panel>
</slab-tabs>

## Long tables

For thousands of rows, set `virtual`. Only the body rows in or near view are laid out, and spacers take the room of the rest, so the scrollbar is the size it would be with all of them. The rows are still all there, so selection, sorting and `selectedRows` reach every one. The Table gets `aria-rowcount` and each row `aria-rowindex`, so a screenreader still says "row 4,002 of 5,001". A row with focus in it stays in the accessibility tree, and keeps focus, when it's scrolled away from.

A `virtual` Table scrolls, so give it a block size. What scrolls is `::part(scroller)`, which fills it, and the Head, Body and Foot are laid out as a table inside that, in `::part(table)`, which is where a width such as `inline-size: 100%` goes. Keep the Column Headers in view with `position: sticky`, and a background so rows don't show through. Rows are taken to be the same height as each other, which is measured from the ones on screen. Columns size to the rows that are rendered, so give them a `width`, or `table-layout: fixed` on `::part(table)`, if they shouldn't shift as it scrolls.

```html
<style>
  slab-table {
    block-size: 30rem;
  }

  slab-table::part(table) {
    inline-size: 100%;
    table-layout: fixed;
  }

  slab-table-column-header {
    background-color: white;
    inset-block-start: 0;
    position: sticky;
  }
</style>

<slab-table aria-label="Pours" virtual>
  <slab-table-head>…</slab-table-head>
  <slab-table-body>
    <slab-table-row>…</slab-table-row>
    <!-- And thousands more -->
  </slab-table-body>
</slab-table>
```

## Keyboard

| Key                                        | What it does                                                                                        |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Tab                                        | Moves through the check boxes, sortable Column Headers, resizers and what's in the Cells, in order. |
| Enter, Space                               | On a sortable Column Header, sorts its column.                                                      |
| Space                                      | On a row's check box, selects or unselects the row. On the head row's, selects every row or none.   |
| Right, Left                                | On a resizer, makes its column 10 pixels wider or narrower. Swapped when it's right to left.        |
| Up, Down                                   | On a resizer, makes its column 10 pixels wider or narrower.                                         |
| Home, End                                  | On a resizer, makes its column `min-width` or `max-width`.                                          |
| Control or Command with Shift and Down, Up | In a body row, moves the row past the next or previous one, when `reorderable`.                     |
