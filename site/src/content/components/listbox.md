---
title: Listbox
group: Selection
element: '[role=listbox]'
apg:
  name: 'Listbox'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/listbox/'
tags: [slab-listbox, slab-option, slab-option-group]
summary: 'A list of Options to pick one or more from, right on the page instead of in a popup.'
example: |
  <slab-styled-listbox label="Crew" multiple reorderable>
    <slab-styled-option value="ana" selected>Ana, finisher</slab-styled-option>
    <slab-styled-option value="ben">Ben, pump operator</slab-styled-option>
    <slab-styled-option value="chen">Chen, form setter</slab-styled-option>
    <slab-styled-option value="dee">Dee, laborer</slab-styled-option>
    <slab-styled-option value="eli" disabled>Eli, on leave</slab-styled-option>
  </slab-styled-listbox>
usage: |
  <slab-listbox label="Size" name="size">
    <slab-option value="s">Small</slab-option>
    <slab-option value="m" selected>Medium</slab-option>
    <slab-option value="l">Large</slab-option>
  </slab-listbox>
---

Option, documented here, is also what [Select](../select/) and
[Combobox](../combobox/) use.

To group Options under a heading, put them in a `slab-option-group` with a `label`. It's a `[role=group]` named by its label, and its Options are still the Listbox's, so the keys and selection work across groups as across the rest. Select and Combobox take Option Groups too, and Combobox hides one while its filter hides every Option in it.

```html
<slab-listbox label="Produce">
  <slab-option-group label="Fruit">
    <slab-option>Apple</slab-option>
    <slab-option>Banana</slab-option>
  </slab-option-group>

  <slab-option-group label="Vegetables">
    <slab-option>Carrot</slab-option>
  </slab-option-group>
</slab-listbox>
```

## Long lists

For thousands of Options, set `virtual`. Only the Options in or near view are laid out, and spacers take the room of the rest, so the scrollbar is the size it would be with all of them. The Options are still all there, so the keys, typeahead, selection and the form value reach every one, and the list scrolls to whichever becomes active. Each Option that's rendered gets `aria-posinset` and `aria-setsize`, so a screenreader still says "4 of 5,000".

Give `::part(listbox)` a block size so it scrolls. Options are taken to be the same height as each other, which is measured from the ones on screen.

```html
<style>
  slab-listbox::part(listbox) {
    block-size: 20rem;
  }
</style>

<slab-listbox label="City" virtual>
  <slab-option>Aachen</slab-option>
  <slab-option>Aalborg</slab-option>
  <!-- And thousands more -->
</slab-listbox>
```

## Loading more

To load Options as they're scrolled to, listen for "loadmore". Listbox dispatches it as the end of its Options nears the user's view, whether the Listbox scrolls or the page does. Set `busy` while you load, then add the Options and unset it. While it's busy, the listbox is `aria-busy`, what's in the `loading` slot shows after the Options, and "loadmore" isn't dispatched. If the end is still in view once it isn't busy, it's dispatched again. When there's nothing more, add nothing and leave `busy` unset, and it won't be dispatched again until the end is scrolled away from and back to.

The `loading` slot is hidden from the accessibility tree, since a listbox may hold only Options. Style it through `::part(loading)` and the Listbox through `:state(busy)`. It works with `virtual` too.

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

export function CityList() {
  const [busy, setBusy] = useState(false);
  const [cities, setCities] = useState(['Aachen']);

  async function onLoadMore() {
    setBusy(true);
    const more = await fetchCities({ after: cities.length });
    setCities((cities) => [...cities, ...more]);
    setBusy(false);
  }

  return (
    <slab-listbox busy={busy} label="City" onloadmore={onLoadMore}>
      {cities.map((city) => (
        <slab-option key={city}>{city}</slab-option>
      ))}
      <span slot="loading">Loading…</span>
    </slab-listbox>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
@state()
private busy = false;

@state()
private cities = ['Aachen'];

async #onLoadMore() {
  this.busy = true;
  const more = await fetchCities({ after: this.cities.length });
  this.cities = [...this.cities, ...more];
  this.busy = false;
}

render() {
  return html`
    <slab-listbox
      label="City"
      .busy=${this.busy}
      @loadmore=${this.#onLoadMore}
    >
      ${this.cities.map((city) => html`<slab-option>${city}</slab-option>`)}
      <span slot="loading">Loading…</span>
    </slab-listbox>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
import { ref } from 'vue';

const busy = ref(false);
const cities = ref(['Aachen']);

async function onLoadMore() {
  busy.value = true;
  const more = await fetchCities({ after: cities.value.length });
  cities.value.push(...more);
  busy.value = false;
}
</script>

<template>
  <slab-listbox label="City" :busy="busy" @loadmore="onLoadMore">
    <slab-option v-for="city in cities" :key="city">{{ city }}</slab-option>
    <span slot="loading">Loading…</span>
  </slab-listbox>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  let busy = $state(false);
  let cities = $state(['Aachen']);

  async function onloadmore() {
    busy = true;
    const more = await fetchCities({ after: cities.length });
    cities.push(...more);
    busy = false;
  }
</script>

<slab-listbox label="City" {busy} {onloadmore}>
  {#each cities as city (city)}
    <slab-option>{city}</slab-option>
  {/each}
  <span slot="loading">Loading…</span>
</slab-listbox>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';

export class CityList extends Component {
  @tracked busy = false;
  @tracked cities = ['Aachen'];

  onLoadMore = async () => {
    this.busy = true;
    const more = await fetchCities({ after: this.cities.length });
    this.cities = [...this.cities, ...more];
    this.busy = false;
  };

  <template>
    <slab-listbox
      label="City"
      busy={{this.busy}}
      {{on "loadmore" this.onLoadMore}}
    >
      {{#each this.cities as |city|}}
        <slab-option>{{city}}</slab-option>
      {{/each}}
      <span slot="loading">Loading…</span>
    </slab-listbox>
  </template>
}
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-listbox label="City">
  <slab-option>Aachen</slab-option>
  <span slot="loading">Loading…</span>
</slab-listbox>

<script type="module">
  const listbox = document.querySelector('slab-listbox');

  listbox.addEventListener('loadmore', async () => {
    listbox.busy = true;

    const cities = await fetchCities({ after: listbox.options.length });

    listbox.append(
      ...cities.map((city) => {
        const option = document.createElement('slab-option');
        option.textContent = city;
        return option;
      }),
    );

    listbox.busy = false;
  });
</script>
```

</slab-tabs-panel>

</slab-tabs>

## Moving Options

Set `reorderable` and the user can move Options, as in the example above. Drag one and drop it on another: on its top half to go before it, and on its bottom half to go after it. Escape puts a dragged Option back, and a press that doesn't move still selects. A touch drags an Option once it's pressed and held for half a second, so a swipe still scrolls, and every move can be made with the keyboard: hold Control or Command and Shift, and press Up or Down to move the active Option past the one beside it. Options move among those in the same Option Group, or among those in none, never into or out of one.

Moving an Option doesn't change which are selected, so there's no "change", though `values` follows the new order. The listbox is described with the keys while it's `reorderable`, from `instructions-label`, and screenreaders hear where an Option lands, such as "Speed moved to position 1 of 3", from `movedLabel`. Word them with `reorderInstructions` and `reorderMoved` in `registerStrings()`.

Listbox moves the Option in the DOM itself, and the Option dispatches "move", which bubbles. In a framework that renders the Options from data, update the data on "move" and key each Option. While an Option is dragged, it has `:state(grabbed)`, and the one it would land by has `:state(drop-before)` or `:state(drop-after)`.

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
export function Priorities() {
  function onMove(event) {
    const item = event.target;
    const siblings = [...item.parentElement.children].filter((child) =>
      child.matches('slab-option'),
    );

    save({ id: item.id, index: siblings.indexOf(item) });
  }

  return (
    <slab-listbox label="Priorities" onmove={onMove} reorderable>
      <slab-option id="cost">Cost</slab-option>
      <slab-option id="speed">Speed</slab-option>
      <slab-option id="finish">Finish</slab-option>
    </slab-listbox>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
#onMove(event: Event) {
  const item = event.target as HTMLElementTagNameMap['slab-option'];
  const siblings = [...(item.parentElement?.children ?? [])].filter((child) =>
    child.matches('slab-option'),
  );

  save({ id: item.id, index: siblings.indexOf(item) });
}

render() {
  return html`
    <slab-listbox label="Priorities" reorderable @move=${this.#onMove}>
      <slab-option id="cost">Cost</slab-option>
      <slab-option id="speed">Speed</slab-option>
      <slab-option id="finish">Finish</slab-option>
    </slab-listbox>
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
    child.matches('slab-option'),
  );

  save({ id: item.id, index: siblings.indexOf(item) });
}
</script>

<template>
  <slab-listbox label="Priorities" reorderable @move="onMove">
    <slab-option id="cost">Cost</slab-option>
    <slab-option id="speed">Speed</slab-option>
    <slab-option id="finish">Finish</slab-option>
  </slab-listbox>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  function onmove(event) {
    const item = event.target;
    const siblings = [...item.parentElement.children].filter((child) =>
      child.matches('slab-option'),
    );

    save({ id: item.id, index: siblings.indexOf(item) });
  }
</script>

<slab-listbox label="Priorities" {onmove} reorderable>
  <slab-option id="cost">Cost</slab-option>
  <slab-option id="speed">Speed</slab-option>
  <slab-option id="finish">Finish</slab-option>
</slab-listbox>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import { on } from '@ember/modifier';

function onMove(event) {
  const item = event.target;
  const siblings = [...item.parentElement.children].filter((child) =>
    child.matches('slab-option'),
  );

  save({ id: item.id, index: siblings.indexOf(item) });
}

<template>
  <slab-listbox label="Priorities" reorderable {{on "move" onMove}}>
    <slab-option id="cost">Cost</slab-option>
    <slab-option id="speed">Speed</slab-option>
    <slab-option id="finish">Finish</slab-option>
  </slab-listbox>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-listbox label="Priorities" reorderable>
  <slab-option id="cost">Cost</slab-option>
  <slab-option id="speed">Speed</slab-option>
  <slab-option id="finish">Finish</slab-option>
</slab-listbox>

<script type="module">
  document.querySelector('slab-listbox').addEventListener('move', (event) => {
    const item = event.target;
    const siblings = [...item.parentElement.children].filter((child) =>
      child.matches('slab-option'),
    );

    save({ id: item.id, index: siblings.indexOf(item) });
  });
</script>
```

</slab-tabs-panel>
</slab-tabs>

## Keyboard

| Key                                        | What it does                                                               |
| ------------------------------------------ | -------------------------------------------------------------------------- |
| Up, Down                                   | Moves the active Option, stopping at each end and skipping disabled ones.  |
| Home, End                                  | Moves to the first or last Option.                                         |
| A character                                | Moves to the next Option whose label starts with what's typed.             |
| Enter, Space                               | Selects the active Option, or toggles it when `multiple` is set.           |
| Control or Command with Shift and Down, Up | Moves the active Option past the next or previous one, when `reorderable`. |

With `multiple`, Shift with Up or Down moves and toggles, Shift with Space
selects from the last selected Option to the active one, Control or Command
with Shift and Home or End selects from the active one to the first or last,
and Control or Command with A selects every Option, or none.
