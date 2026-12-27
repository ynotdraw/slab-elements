---
title: Combobox
group: Selection
element: '<input role=combobox>'
apg:
  name: 'Combobox'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/'
tags: [slab-combobox]
summary: 'A text input that filters a list of Options as you type, to pick one or, with `multiple`, several as removable tags.'
example: |
  <div class="stack">
    <slab-styled-combobox label="Supplier" placeholder="Start typing a name">
      <slab-styled-option value="alder">Alder Ready-Mix</slab-styled-option>
      <slab-styled-option value="basalt">Basalt Concrete Co.</slab-styled-option>
      <slab-styled-option value="cascade">Cascade Aggregates</slab-styled-option>
      <slab-styled-option value="delta">Delta Batch Plant</slab-styled-option>
      <slab-styled-option value="eagle" disabled>Eagle Rock Materials</slab-styled-option>
    </slab-styled-combobox>
    <slab-styled-combobox label="Crews" placeholder="Add a crew" multiple>
      <slab-styled-option value="north" selected>North Yard</slab-styled-option>
      <slab-styled-option value="south">South Yard</slab-styled-option>
      <slab-styled-option value="finishers" selected>Finishers</slab-styled-option>
      <slab-styled-option value="pump">Pump Truck</slab-styled-option>
      <slab-styled-option value="night">Night Pour</slab-styled-option>
    </slab-styled-combobox>
  </div>
usage: |
  <slab-combobox label="Language" name="language">
    <slab-option value="en">English</slab-option>
    <slab-option value="es">Spanish</slab-option>
    <slab-option value="fr">French</slab-option>
  </slab-combobox>
---

Its Options, and Option Groups, are the same ones [Listbox](../listbox/) uses.

With `multiple`, each selected Option is shown before the input as a tag, a button that removes it. Choosing an Option toggles it and leaves the listbox open for the next one. `values` lists them in the order they were chosen, and each is submitted as its own entry, the way a `<select multiple>` submits them. `removeLabel` names the tags' buttons, "Remove" and the Option's text by default.

With `readonly`, the value can't be changed but the Combobox can still be focused, read and submitted, where `disabled` leaves it out of the form. The listbox doesn't open, the tags are text rather than buttons, and the host is `:state(readonly)`.

`show()`, `hide()` and `toggle()` open and close the listbox from code, as `open` does. `showPicker()` opens it too, but like a native input's, it only works from a user gesture, such as a click, and throws while it's disabled or read-only.

## Long lists

For thousands of Options, set `virtual`, as on [Listbox](../listbox/#long-lists). Only the Options in or near view are laid out, filtering and the arrow keys still reach every one, and the listbox scrolls to the selected Option as it opens. Give `::part(listbox)` a maximum block size so it scrolls.

```html
<style>
  slab-combobox::part(listbox) {
    max-block-size: 20rem;
  }
</style>

<slab-combobox label="City" virtual>
  <slab-option>Aachen</slab-option>
  <slab-option>Aalborg</slab-option>
  <!-- And thousands more -->
</slab-combobox>
```

## Searching as the user types

To search for Options somewhere else, such as on a server, listen for "search". Combobox dispatches it each time what's typed changes, and `query` is what's typed. Set `filter` to one that matches every Option, so the Combobox shows the Options you load instead of filtering them again. Set `busy` while you load, then replace the Options and unset it. While it's busy, the listbox stays open even when there are no Options yet, so its `loading` slot shows, and screenreaders hear how many results there are once it isn't busy.

A user types faster than a server answers, so check that `query` is still what you searched for before you use an answer.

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

// Every Option matches, since they're already the results.
const everyOption = () => true;

export function CitySearch() {
  const [busy, setBusy] = useState(false);
  const [cities, setCities] = useState([]);

  async function onSearch(event) {
    const combobox = event.target;
    const { query } = combobox;

    setBusy(true);
    const found = await fetchCities({ query });

    // Typed over by now.
    if (combobox.query !== query) {
      return;
    }

    setCities(found);
    setBusy(false);
  }

  return (
    <slab-combobox
      busy={busy}
      filter={everyOption}
      label="City"
      onsearch={onSearch}
    >
      {cities.map((city) => (
        <slab-option key={city}>{city}</slab-option>
      ))}
      <span slot="loading">Searching…</span>
    </slab-combobox>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
@state()
private busy = false;

@state()
private cities: string[] = [];

async #onSearch(event: Event) {
  const combobox = event.target as HTMLElementTagNameMap['slab-combobox'];
  const { query } = combobox;

  this.busy = true;
  const cities = await fetchCities({ query });

  // Typed over by now.
  if (combobox.query !== query) {
    return;
  }

  this.cities = cities;
  this.busy = false;
}

render() {
  return html`
    <slab-combobox
      label="City"
      .busy=${this.busy}
      .filter=${() => true}
      @search=${this.#onSearch}
    >
      ${this.cities.map((city) => html`<slab-option>${city}</slab-option>`)}
      <span slot="loading">Searching…</span>
    </slab-combobox>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
import { ref } from 'vue';

const busy = ref(false);
const cities = ref([]);

// Every Option matches, since they're already the results.
const everyOption = () => true;

async function onSearch(event) {
  const combobox = event.target;
  const { query } = combobox;

  busy.value = true;
  const found = await fetchCities({ query });

  // Typed over by now.
  if (combobox.query !== query) {
    return;
  }

  cities.value = found;
  busy.value = false;
}
</script>

<template>
  <slab-combobox
    label="City"
    :busy="busy"
    :filter="everyOption"
    @search="onSearch"
  >
    <slab-option v-for="city in cities" :key="city">{{ city }}</slab-option>
    <span slot="loading">Searching…</span>
  </slab-combobox>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  let busy = $state(false);
  let cities = $state([]);

  async function onsearch(event) {
    const combobox = event.target;
    const { query } = combobox;

    busy = true;
    const found = await fetchCities({ query });

    // Typed over by now.
    if (combobox.query !== query) {
      return;
    }

    cities = found;
    busy = false;
  }
</script>

<slab-combobox label="City" {busy} filter={() => true} {onsearch}>
  {#each cities as city (city)}
    <slab-option>{city}</slab-option>
  {/each}
  <span slot="loading">Searching…</span>
</slab-combobox>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';

export class CitySearch extends Component {
  @tracked busy = false;
  @tracked cities = [];

  // Every Option matches, since they're already the results.
  everyOption = () => true;

  onSearch = async (event) => {
    const combobox = event.target;
    const { query } = combobox;

    this.busy = true;
    const cities = await fetchCities({ query });

    // Typed over by now.
    if (combobox.query !== query) {
      return;
    }

    this.cities = cities;
    this.busy = false;
  };

  <template>
    <slab-combobox
      label="City"
      busy={{this.busy}}
      filter={{this.everyOption}}
      {{on "search" this.onSearch}}
    >
      {{#each this.cities as |city|}}
        <slab-option>{{city}}</slab-option>
      {{/each}}
      <span slot="loading">Searching…</span>
    </slab-combobox>
  </template>
}
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-combobox label="City">
  <span slot="loading">Searching…</span>
</slab-combobox>

<script type="module">
  const combobox = document.querySelector('slab-combobox');

  combobox.filter = () => true;

  combobox.addEventListener('search', async () => {
    const { query } = combobox;

    combobox.busy = true;
    const cities = await fetchCities({ query });

    // Typed over by now.
    if (combobox.query !== query) {
      return;
    }

    combobox.replaceChildren(
      ...cities.map((city) => {
        const option = document.createElement('slab-option');
        option.textContent = city;
        return option;
      }),
      combobox.querySelector('[slot="loading"]'),
    );

    combobox.busy = false;
  });
</script>
```

</slab-tabs-panel>

</slab-tabs>

## Loading more

To load Options as they're scrolled to, listen for "loadmore". While the listbox is open, Combobox dispatches it as the end of its Options nears the user's view. Set `busy` while you load, then add the Options and unset it. While it's busy, the listbox is `aria-busy`, what's in the `loading` slot shows after the Options, and "loadmore" isn't dispatched. If you added Options and the end is still in view once it isn't busy, it's dispatched again. When there's nothing more, add nothing and unset `busy`, and it won't be dispatched again until the end is scrolled away from and back to, or the listbox is closed and opened again.

While it's busy, the listbox stays open even when no Option matches what's typed, so the `loading` slot shows, and the count of results that screenreaders hear waits until it isn't busy. The `loading` slot is hidden from the accessibility tree, since a listbox may hold only Options. Style it through `::part(loading)` and the Combobox through `:state(busy)`.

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

export function CityPicker() {
  const [busy, setBusy] = useState(false);
  const [cities, setCities] = useState(['Aachen']);

  async function onLoadMore() {
    setBusy(true);
    const more = await fetchCities({ after: cities.length });
    setCities((cities) => [...cities, ...more]);
    setBusy(false);
  }

  return (
    <slab-combobox busy={busy} label="City" onloadmore={onLoadMore}>
      {cities.map((city) => (
        <slab-option key={city}>{city}</slab-option>
      ))}
      <span slot="loading">Loading…</span>
    </slab-combobox>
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
    <slab-combobox
      label="City"
      .busy=${this.busy}
      @loadmore=${this.#onLoadMore}
    >
      ${this.cities.map((city) => html`<slab-option>${city}</slab-option>`)}
      <span slot="loading">Loading…</span>
    </slab-combobox>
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
  <slab-combobox label="City" :busy="busy" @loadmore="onLoadMore">
    <slab-option v-for="city in cities" :key="city">{{ city }}</slab-option>
    <span slot="loading">Loading…</span>
  </slab-combobox>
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

<slab-combobox label="City" {busy} {onloadmore}>
  {#each cities as city (city)}
    <slab-option>{city}</slab-option>
  {/each}
  <span slot="loading">Loading…</span>
</slab-combobox>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';

export class CityPicker extends Component {
  @tracked busy = false;
  @tracked cities = ['Aachen'];

  onLoadMore = async () => {
    this.busy = true;
    const more = await fetchCities({ after: this.cities.length });
    this.cities = [...this.cities, ...more];
    this.busy = false;
  };

  <template>
    <slab-combobox
      label="City"
      busy={{this.busy}}
      {{on "loadmore" this.onLoadMore}}
    >
      {{#each this.cities as |city|}}
        <slab-option>{{city}}</slab-option>
      {{/each}}
      <span slot="loading">Loading…</span>
    </slab-combobox>
  </template>
}
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-combobox label="City">
  <slab-option>Aachen</slab-option>
  <span slot="loading">Loading…</span>
</slab-combobox>

<script type="module">
  const combobox = document.querySelector('slab-combobox');

  combobox.addEventListener('loadmore', async () => {
    combobox.busy = true;

    const cities = await fetchCities({ after: combobox.options.length });

    combobox.append(
      ...cities.map((city) => {
        const option = document.createElement('slab-option');
        option.textContent = city;
        return option;
      }),
    );

    combobox.busy = false;
  });
</script>
```

</slab-tabs-panel>

</slab-tabs>

## Keyboard

| Key       | What it does                                                                                    |
| --------- | ----------------------------------------------------------------------------------------------- |
| Up, Down  | Opens the listbox and moves the active Option, stopping at each end and skipping disabled ones. |
| Alt+Down  | Opens the listbox without moving.                                                               |
| Alt+Up    | Closes the listbox.                                                                             |
| Enter     | Selects the active Option and closes the listbox.                                               |
| Escape    | Closes the listbox, and a second Escape clears the input.                                       |
| Home, End | Move the caret, as in any input.                                                                |

With `multiple`, Enter toggles the active Option and leaves the listbox open, and a second Escape clears only what's typed. These are added:

| Key                             | What it does                                                                                    |
| ------------------------------- | ----------------------------------------------------------------------------------------------- |
| Backspace                       | In an empty input, removes the last tag.                                                        |
| Left                            | At the start of the input, moves to the last tag.                                               |
| Left, Right                     | On a tag, moves to the previous or next one. Right from the last goes back to the input.        |
| Backspace, Delete, Enter, Space | On a tag, removes it and moves to the one that takes its place, or the input when there's none. |
| Escape                          | On a tag, goes back to the input.                                                               |
