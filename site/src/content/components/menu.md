---
title: Menu
group: Navigation
element: '[role=menu] + [popover]'
apg:
  name: 'Menu Button'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/'
tags: [slab-menu, slab-menu-item, slab-menu-group]
summary: "A button that opens a list of actions. It's the APG's menu button, keyboard and all."
example: |
  <slab-styled-menu label="Job actions">
    <button class="styled-button" slot="anchor" type="button">Actions</button>

    <slab-styled-menu-item>Schedule a pour</slab-styled-menu-item>
    <slab-styled-menu-item>Duplicate job</slab-styled-menu-item>

    <slab-styled-menu label="Export report">
      <slab-styled-menu-item slot="anchor">Export report</slab-styled-menu-item>
      <slab-styled-menu-item>PDF</slab-styled-menu-item>
      <slab-styled-menu-item>Spreadsheet</slab-styled-menu-item>
    </slab-styled-menu>

    <slab-styled-menu-item disabled>Call the inspector</slab-styled-menu-item>

    <slab-styled-menu-group label="Crew">
      <slab-styled-menu-item type="radio" checked>Day shift</slab-styled-menu-item>
      <slab-styled-menu-item type="radio">Night shift</slab-styled-menu-item>
    </slab-styled-menu-group>
  </slab-styled-menu>
usage: |
  <slab-menu label="File">
    <button slot="anchor">File</button>

    <slab-menu-item>New</slab-menu-item>
    <slab-menu-item>Open…</slab-menu-item>
    <slab-menu-item disabled>Save</slab-menu-item>
  </slab-menu>
---

To do something when a Menu Item is chosen, listen for its "click".

A Menu Item with `type="checkbox"` or `type="radio"` is a `menuitemcheckbox` or `menuitemradio`, and a click checks it before your "click" listener hears it. Put each set of radios in a `slab-menu-group` with a `label`, so they're named together and a click unchecks only the radios in that group.

```html
<slab-menu label="View">
  <button slot="anchor">View</button>

  <slab-menu-item type="checkbox" checked>Show grid</slab-menu-item>

  <slab-menu-group label="Units">
    <slab-menu-item type="radio" checked>Metric</slab-menu-item>
    <slab-menu-item type="radio">Imperial</slab-menu-item>
  </slab-menu-group>
</slab-menu>
```

## Submenus

Put a `slab-menu` inside another, with a `slab-menu-item` in its `anchor` slot, to make a submenu. Its Menu Item is one of its parent's, and opens it beside the parent. Give the submenu a `label`, usually the same as its Menu Item's.

```html
<slab-menu label="File">
  <button slot="anchor">File</button>

  <slab-menu-item>New</slab-menu-item>

  <slab-menu label="Share">
    <slab-menu-item slot="anchor">Share</slab-menu-item>

    <slab-menu-item>Email</slab-menu-item>
    <slab-menu-item>Message</slab-menu-item>
  </slab-menu>
</slab-menu>
```

Resting the pointer on a submenu's Menu Item for a moment opens it, and moving on to another of its parent's Menu Items closes it after the same moment, so the pointer can cut across on its way in. A click on a Menu Item in a submenu closes every Menu it's in.

## Links

Give a Menu Item an `href` and it's a link. A click, Enter or Space goes there. It's a real link, so Command-click and Control-click open a new tab, and a right-click opens the browser's menu for links. It takes a native link's `target`, `rel` and `download` too.

```html
<slab-menu label="Account">
  <button slot="anchor">Account</button>

  <slab-menu-item href="/settings">Settings</slab-menu-item>
  <slab-menu-item href="/invoice.pdf" download>Download invoice</slab-menu-item>
  <slab-menu-item href="https://example.com/help" target="_blank">
    Help
  </slab-menu-item>
  <slab-menu-item>Sign out</slab-menu-item>
</slab-menu>
```

To route on the client, listen for its "click" and call `preventDefault()`, as you would on a native link. Screenreaders still hear a menu item, which is how the APG has links in a menu. `href` is ignored on a checkbox, a radio, a disabled Menu Item, and one that opens a submenu.

For a site's navigation, use [Navigation Menu](/components/navigation-menu/) instead.

## Loading Menu Items

To load Menu Items when the menu opens, listen for "loadmore". Menu dispatches it while it's open and the end of its Menu Items is in view, so an empty one dispatches it as it opens. Set `busy` while you load, then add the Menu Items and unset it. While it's busy, the menu is `aria-busy`, and what's in the `loading` slot shows after the Menu Items. If the menu opened empty, the first Menu Item becomes the active one once they're in.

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

export function AssignMenu() {
  const [busy, setBusy] = useState(false);
  const [people, setPeople] = useState();

  async function onLoadMore() {
    if (people) return;

    setBusy(true);
    setPeople(await fetchPeople());
    setBusy(false);
  }

  return (
    <slab-menu busy={busy} label="Assign to" onloadmore={onLoadMore}>
      <button slot="anchor">Assign</button>

      {people?.map((person) => (
        <slab-menu-item key={person}>{person}</slab-menu-item>
      ))}
      <span slot="loading">Loading…</span>
    </slab-menu>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
@state()
private busy = false;

@state()
private people?: string[];

async #onLoadMore() {
  if (this.people) return;

  this.busy = true;
  this.people = await fetchPeople();
  this.busy = false;
}

render() {
  return html`
    <slab-menu
      label="Assign to"
      .busy=${this.busy}
      @loadmore=${this.#onLoadMore}
    >
      <button slot="anchor">Assign</button>

      ${this.people?.map(
        (person) => html`<slab-menu-item>${person}</slab-menu-item>`,
      )}
      <span slot="loading">Loading…</span>
    </slab-menu>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
import { ref } from 'vue';

const busy = ref(false);
const people = ref();

async function onLoadMore() {
  if (people.value) return;

  busy.value = true;
  people.value = await fetchPeople();
  busy.value = false;
}
</script>

<template>
  <slab-menu label="Assign to" :busy="busy" @loadmore="onLoadMore">
    <button slot="anchor">Assign</button>

    <slab-menu-item v-for="person in people" :key="person">
      {{ person }}
    </slab-menu-item>
    <span slot="loading">Loading…</span>
  </slab-menu>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  let busy = $state(false);
  let people = $state();

  async function onloadmore() {
    if (people) return;

    busy = true;
    people = await fetchPeople();
    busy = false;
  }
</script>

<slab-menu label="Assign to" {busy} {onloadmore}>
  <button slot="anchor">Assign</button>

  {#each people ?? [] as person (person)}
    <slab-menu-item>{person}</slab-menu-item>
  {/each}
  <span slot="loading">Loading…</span>
</slab-menu>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';

export class AssignMenu extends Component {
  @tracked busy = false;
  @tracked people;

  onLoadMore = async () => {
    if (this.people) return;

    this.busy = true;
    this.people = await fetchPeople();
    this.busy = false;
  };

  <template>
    <slab-menu
      label="Assign to"
      busy={{this.busy}}
      {{on "loadmore" this.onLoadMore}}
    >
      <button slot="anchor">Assign</button>

      {{#each this.people as |person|}}
        <slab-menu-item>{{person}}</slab-menu-item>
      {{/each}}
      <span slot="loading">Loading…</span>
    </slab-menu>
  </template>
}
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-menu label="Assign to">
  <button slot="anchor">Assign</button>
  <span slot="loading">Loading…</span>
</slab-menu>

<script type="module">
  const menu = document.querySelector('slab-menu');

  async function onLoadMore() {
    menu.busy = true;

    const people = await fetchPeople();

    menu.append(
      ...people.map((person) => {
        const item = document.createElement('slab-menu-item');
        item.textContent = person;
        return item;
      }),
    );

    menu.busy = false;
  }

  menu.addEventListener('loadmore', onLoadMore, { once: true });
</script>
```

</slab-tabs-panel>

</slab-tabs>

It's dispatched each time the menu opens with the end in view, and again after `busy` is unset if you added Menu Items and the end is still in view. That's why the example loads only once.

To load more as the user scrolls, give `::part(popover)` a `max-block-size` and `overflow: auto`, and add the next page each time instead. When there's nothing more, add nothing and unset `busy`, and it won't be dispatched again until the end is scrolled away from and back to, or the menu is closed and opened again. The Down arrow stops at the last Menu Item while more is loading, instead of wrapping to the first.

A submenu loads its own Menu Items the same way. "loadmore" doesn't bubble, so listen for it on the submenu itself.

The `loading` slot is hidden from the accessibility tree, since a menu may hold only Menu Items. Style it through `::part(loading)` and the Menu through `:state(busy)`.

## Keyboard

| Key                | What it does                                                                                                |
| ------------------ | ----------------------------------------------------------------------------------------------------------- |
| Enter, Space, Down | On the anchor, opens the menu at the first Menu Item.                                                       |
| Up                 | On the anchor, opens the menu at the last Menu Item.                                                        |
| Up, Down           | Moves to the previous or next Menu Item, wrapping and skipping disabled ones.                               |
| Home, End          | Moves to the first or last Menu Item.                                                                       |
| A character        | Moves to the next Menu Item whose label starts with what's typed.                                           |
| Enter, Space       | Clicks the active Menu Item and closes the menu, or opens its submenu. Goes to its `href` when it's a link. |
| Escape             | Closes the menu and returns focus to the anchor.                                                            |
| Tab                | Closes the menu and moves focus on.                                                                         |
| Right              | On a Menu Item with a submenu, opens it at its first Menu Item.                                             |
| Left               | In a submenu, closes it and returns focus to its Menu Item.                                                 |
| Escape             | In a submenu, closes only the submenu and returns focus to its Menu Item.                                   |
