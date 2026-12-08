---
title: Button Group
group: Navigation
element: '[role=group]'
tags: [slab-button-group]
summary: 'Buttons that belong together, named as a group. Make a split button from one with a Menu.'
example: |
  <div class="stack">
    <slab-styled-button-group label="Pour date">
      <button class="styled-group-button" type="button">Earlier</button>
      <button class="styled-group-button" type="button">Today</button>
      <button class="styled-group-button" type="button">Later</button>
    </slab-styled-button-group>

    <slab-styled-button-group label="Schedule">
      <button class="styled-group-button" type="button">Schedule a pour</button>

      <slab-styled-menu align="end" label="More ways to schedule">
        <button aria-label="More ways to schedule" class="styled-group-button" slot="anchor" type="button">▾</button>

        <slab-styled-menu-item>Schedule for tomorrow</slab-styled-menu-item>
        <slab-styled-menu-item>Schedule a repeat pour</slab-styled-menu-item>
      </slab-styled-menu>
    </slab-styled-button-group>
  </div>
usage: |
  <slab-button-group label="Zoom">
    <button>Zoom out</button>
    <button>Reset</button>
    <button>Zoom in</button>
  </slab-button-group>
---

The buttons are your own, so there's no ARIA to write but the group's `label`. Tab moves through each of them, as it would without the group. For a set of controls that Tab reaches once, with the arrow keys moving between them, use a [Toolbar](/components/toolbar/), and for buttons that stay pressed, a [Toggle Group](/components/toggle-group/).

`orientation` says which way the buttons run, for your styles to read with `:host([orientation='vertical'])` or `slab-button-group[orientation='vertical']`. A group has no orientation in ARIA, so nothing else changes.

## Split button

A split button is a Button Group of two: a `<button>` for the main action, and a [Menu](/components/menu/) whose anchor is a second `<button>`, for the other actions. The second is usually only an arrow, so name it with `aria-label`. The Menu gives it `aria-haspopup` and `aria-expanded`. Set the Menu's `align` to "end", so it lines up with the group's end edge rather than centering under the arrow.

Listen for "click" on the main button and on each Menu Item.

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
export function SaveButton() {
  return (
    <slab-button-group label="Save">
      <button onClick={save}>Save</button>

      <slab-menu align="end" label="More ways to save">
        <button aria-label="More ways to save" slot="anchor">
          ▾
        </button>

        <slab-menu-item onClick={saveAsDraft}>Save as draft</slab-menu-item>
        <slab-menu-item onClick={saveAndClose}>Save and close</slab-menu-item>
      </slab-menu>
    </slab-button-group>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
render() {
  return html`
    <slab-button-group label="Save">
      <button @click=${save}>Save</button>

      <slab-menu align="end" label="More ways to save">
        <button aria-label="More ways to save" slot="anchor">▾</button>

        <slab-menu-item @click=${saveAsDraft}>Save as draft</slab-menu-item>
        <slab-menu-item @click=${saveAndClose}>Save and close</slab-menu-item>
      </slab-menu>
    </slab-button-group>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<template>
  <slab-button-group label="Save">
    <button @click="save">Save</button>

    <slab-menu align="end" label="More ways to save">
      <button aria-label="More ways to save" slot="anchor">▾</button>

      <slab-menu-item @click="saveAsDraft">Save as draft</slab-menu-item>
      <slab-menu-item @click="saveAndClose">Save and close</slab-menu-item>
    </slab-menu>
  </slab-button-group>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<slab-button-group label="Save">
  <button onclick={save}>Save</button>

  <slab-menu align="end" label="More ways to save">
    <button aria-label="More ways to save" slot="anchor">▾</button>

    <slab-menu-item onclick={saveAsDraft}>Save as draft</slab-menu-item>
    <slab-menu-item onclick={saveAndClose}>Save and close</slab-menu-item>
  </slab-menu>
</slab-button-group>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import { on } from '@ember/modifier';

<template>
  <slab-button-group label="Save">
    <button {{on "click" save}}>Save</button>

    <slab-menu align="end" label="More ways to save">
      <button aria-label="More ways to save" slot="anchor">▾</button>

      <slab-menu-item {{on "click" saveAsDraft}}>Save as draft</slab-menu-item>
      <slab-menu-item {{on "click" saveAndClose}}>Save and close</slab-menu-item>
    </slab-menu>
  </slab-button-group>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-button-group label="Save">
  <button id="save">Save</button>

  <slab-menu align="end" label="More ways to save">
    <button aria-label="More ways to save" slot="anchor">▾</button>

    <slab-menu-item id="save-as-draft">Save as draft</slab-menu-item>
    <slab-menu-item id="save-and-close">Save and close</slab-menu-item>
  </slab-menu>
</slab-button-group>

<script type="module">
  document.querySelector('#save').addEventListener('click', save);
  document
    .querySelector('#save-as-draft')
    .addEventListener('click', saveAsDraft);
  document
    .querySelector('#save-and-close')
    .addEventListener('click', saveAndClose);
</script>
```

</slab-tabs-panel>

</slab-tabs>

## Keyboard

| Key | What it does                                                                                           |
| --- | ------------------------------------------------------------------------------------------------------ |
| Tab | Moves to the next button, as it would without the group. In a split button, the arrow is its own stop. |
