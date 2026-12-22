---
title: Command Palette
group: Overlays
element: '<dialog> + <input role=combobox>'
apg:
  name: 'Combobox'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/'
tags: [slab-command-palette]
summary: "A search for commands, opened as a modal with `showModal()`: type to filter a list of Options, then Enter runs the best match. It's a Combobox in a Dialog."
example: |
  <button class="styled-button" type="button" data-show-modal="command-palette-example">
    Search commands
  </button>

  <slab-styled-command-palette
    id="command-palette-example"
    label="Commands"
    placeholder="Type a command"
    closedby="any"
    hide-label
  >
    <slab-styled-option value="schedule">Schedule a pour</slab-styled-option>
    <slab-styled-option value="order">Order ready-mix</slab-styled-option>
    <slab-styled-option value="crew">Assign a crew</slab-styled-option>
    <slab-styled-option value="forms">Strip the forms</slab-styled-option>
    <slab-styled-option value="cure" disabled>Log a cure test</slab-styled-option>
    <slab-styled-option value="invoice">Send an invoice</slab-styled-option>
    <span slot="empty">No commands match.</span>
  </slab-styled-command-palette>
usage: |
  <slab-command-palette label="Commands" placeholder="Type a command">
    <slab-option value="new-file">New file</slab-option>
    <slab-option value="open-file">Open file</slab-option>
    <slab-option value="settings">Settings</slab-option>
    <span slot="empty">No results</span>
  </slab-command-palette>
---

It's [Dialog](../dialog/) with a [Combobox](../combobox/)'s input and listbox inside, and its Options are the same ones Combobox uses. Open it as a modal with `showModal()`, or non-modally by setting `open` or calling `show()`. Choosing an Option closes it with that Option's `value` as `returnValue`, so a "close" handler knows what to run. Its Close button, Escape, or a click outside with `closedby="any"` closes it with an empty `returnValue`. The Close button is there because not every browser supports `closedby` (iOS Safari doesn't), so on a phone it's the only way out short of choosing something. Slot your own text or icon into `close` to change what it says.

Choosing an Option also sends "run" from that Option, so a "run" handler can read the command from `event.target.value`. Put a [Keyboard Shortcut](../keyboard-shortcut/) in an Option to show that command's keys beside it. Pressing them runs the Option whether the palette is open or not. If it's open, the palette closes, as it would for a click. If it's closed, it stays closed and sends only "run", since a native dialog never sends "close" while it's closed. So with shortcuts, run commands from "run" rather than "close". A Keyboard Shortcut in the button that opens the palette, such as `Mod+K`, opens it, as the `keydown` handlers below do by hand.

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
import { useEffect, useRef } from 'react';

export function Commands() {
  const palette = useRef(null);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        palette.current.showModal();
      }
    }

    document.addEventListener('keydown', onKeyDown);

    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  function onClose(event) {
    if (event.target.returnValue) {
      run(event.target.returnValue);
    }
  }

  return (
    <slab-command-palette label="Commands" onclose={onClose} ref={palette}>
      <slab-option value="new-file">New file</slab-option>
      <slab-option value="settings">Settings</slab-option>
    </slab-command-palette>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
@query('slab-command-palette')
private palette?: HTMLElementTagNameMap['slab-command-palette'];

#onKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    this.palette?.showModal();
  }
};

connectedCallback() {
  super.connectedCallback();
  document.addEventListener('keydown', this.#onKeyDown);
}

disconnectedCallback() {
  super.disconnectedCallback();
  document.removeEventListener('keydown', this.#onKeyDown);
}

#onClose() {
  if (this.palette?.returnValue) {
    run(this.palette.returnValue);
  }
}

render() {
  return html`
    <slab-command-palette label="Commands" @close=${this.#onClose}>
      <slab-option value="new-file">New file</slab-option>
      <slab-option value="settings">Settings</slab-option>
    </slab-command-palette>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
import { onMounted, onUnmounted, useTemplateRef } from 'vue';

const palette = useTemplateRef('palette');

function onKeyDown(event) {
  if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    palette.value.showModal();
  }
}

onMounted(() => document.addEventListener('keydown', onKeyDown));
onUnmounted(() => document.removeEventListener('keydown', onKeyDown));

function onClose() {
  if (palette.value.returnValue) {
    run(palette.value.returnValue);
  }
}
</script>

<template>
  <slab-command-palette label="Commands" ref="palette" @close="onClose">
    <slab-option value="new-file">New file</slab-option>
    <slab-option value="settings">Settings</slab-option>
  </slab-command-palette>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  let palette;

  function onkeydown(event) {
    if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      palette.showModal();
    }
  }

  function onclose() {
    if (palette.returnValue) {
      run(palette.returnValue);
    }
  }
</script>

<svelte:document {onkeydown} />

<slab-command-palette bind:this={palette} label="Commands" {onclose}>
  <slab-option value="new-file">New file</slab-option>
  <slab-option value="settings">Settings</slab-option>
</slab-command-palette>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import { on } from '@ember/modifier';
import { modifier } from 'ember-modifier';

const openOnModK = modifier((palette) => {
  function onKeyDown(event) {
    if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      palette.showModal();
    }
  }

  document.addEventListener('keydown', onKeyDown);

  return () => document.removeEventListener('keydown', onKeyDown);
});

function onClose(event) {
  if (event.target.returnValue) {
    run(event.target.returnValue);
  }
}

<template>
  <slab-command-palette label="Commands" {{openOnModK}} {{on "close" onClose}}>
    <slab-option value="new-file">New file</slab-option>
    <slab-option value="settings">Settings</slab-option>
  </slab-command-palette>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```js
const palette = document.querySelector('slab-command-palette');

document.addEventListener('keydown', (event) => {
  if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    palette.showModal();
  }
});

palette.addEventListener('close', () => {
  if (palette.returnValue) {
    run(palette.returnValue);
  }
});
```

</slab-tabs-panel>

</slab-tabs>

Typing filters the Options by their text. Replace `filter` to match on more, like keywords, or listen for "input" and read `query` to fetch results as the user types. What's slotted into `empty` is shown, and announced, when nothing matches. Once typing pauses, screenreaders are also told how many Options are left, such as "3 results". Set `resultsLabel` to a function of the count to change what they're told.

## Keyboard

| Key       | What it does                                                                           |
| --------- | -------------------------------------------------------------------------------------- |
| Up, Down  | Move the active Option, stopping at each end and skipping disabled ones.               |
| Enter     | Chooses the active Option and closes the palette. Typing makes the first match active. |
| Tab       | Moves between the input and the Close button. Focus stays in the palette.              |
| Escape    | Closes the palette and dispatches "cancel", which can be canceled to keep it open.     |
| Home, End | Move the caret, as in any input.                                                       |
