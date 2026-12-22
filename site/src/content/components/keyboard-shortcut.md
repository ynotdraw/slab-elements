---
title: Keyboard Shortcut
group: Navigation
element: '<kbd> + aria-keyshortcuts'
tags: [slab-keyboard-shortcut]
summary: 'Keys that press a button, open a summary or focus a field from anywhere on the page, shown the way each platform writes them.'
example: |
  <div class="stack">
    <slab-styled-search-field id="shortcut-search" label="Search the job"></slab-styled-search-field>
    <p>
      Press <slab-styled-keyboard-shortcut for="shortcut-search" keys="s"></slab-styled-keyboard-shortcut> to search.
    </p>
    <slab-styled-toggle-button>
      Pump on site
      <slab-styled-keyboard-shortcut keys="p"></slab-styled-keyboard-shortcut>
    </slab-styled-toggle-button>
    <details>
      <summary>
        Mix design
        <slab-styled-keyboard-shortcut keys="m"></slab-styled-keyboard-shortcut>
      </summary>
      4,000 psi, 3/4-inch stone, 4-inch slump.
    </details>
  </div>
usage: |
  <button type="button">
    Save
    <slab-keyboard-shortcut keys="Mod+S"></slab-keyboard-shortcut>
  </button>
---

Put it inside the button, link, `<summary>`, form control or custom element it presses, or point at one with `for`, the way a `<label>` names its control. Pressing its keys anywhere on the page clicks that control, or focuses it if it's a text field, as [`accesskey`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/accesskey) would. `control` is the element it presses.

Write `keys` the way [`aria-keyshortcuts`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-keyshortcuts) is written: modifiers and a key joined by "+", such as `Control+Shift+P`, with more than one shortcut separated by spaces. The key is a `KeyboardEvent.key`, such as `k`, `/`, `Enter` or `ArrowUp`, and `Space` is the space bar. `Mod` is Command on a Mac, iPhone or iPad and Control everywhere else, so `Mod+K` is ⌘K on a Mac and Ctrl+K on Windows.

It shows the first shortcut the way the platform writes it, ⌘K on a Mac and Ctrl+K elsewhere, with each key in a `key` part. Put your own text or icons inside it to show those instead, and register strings to show the keys in another language. It gives its control the keys as `aria-keyshortcuts`, alongside any the control already has, so a screenreader says them when it reads the control. Inside its control, the keys it shows are hidden from screenreaders so they aren't read twice.

## What it leaves alone

A shortcut should never get in the way of typing, or of anything else on the page:

- A key without Control, Alt or Meta, such as `s` or `?`, doesn't run while someone's typing in a field. One with Control, Alt or Meta does.
- Nothing runs while it's `disabled` or its control is, or while a key is held down and repeating.
- While a modal is open, only the shortcuts inside it run.
- A key something else has already handled, by canceling its "keydown", doesn't run.
- When two shortcuts share keys, only one runs. One whose control is on screen wins over one that's hidden, such as a copy in a closed tab, and otherwise the first one on the page wins. A shortcut in a closed Menu or Command Palette still runs when no shown one shares its keys.

Shift is ignored for a symbol such as `?` or `+`, since which symbols need Shift depends on the keyboard. A letter or a digit also matches by where its key is, so `Alt+C` works on a Mac, where Option+C types "ç", and `Mod+K` works on a keyboard for another script.

Pick keys the browser and screenreaders don't already use. Single keys are the easiest to press but the easiest to hit by accident, and some screenreaders take them for their own navigation while browsing a page, so give anything important a modifier too.

## Doing something else

Pressing the keys sends "shortcut" from the element, before its control is clicked or focused. Cancel it to do something else, or leave off the control and listen for it:

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
function Help({ onOpen }) {
  return (
    <p>
      Press <slab-keyboard-shortcut keys="?" onshortcut={onOpen} /> for help.
    </p>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```js
render() {
  return html`<p>
    Press
    <slab-keyboard-shortcut keys="?" @shortcut=${this.openHelp}></slab-keyboard-shortcut>
    for help.
  </p>`;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<template>
  <p>
    Press
    <slab-keyboard-shortcut
      keys="?"
      @shortcut="openHelp"
    ></slab-keyboard-shortcut>
    for help.
  </p>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<p>
  Press <slab-keyboard-shortcut keys="?" onshortcut={openHelp}></slab-keyboard-shortcut>
  for help.
</p>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
<template>
  <p>
    Press
    <slab-keyboard-shortcut keys="?" {{on "shortcut" @openHelp}}></slab-keyboard-shortcut>
    for help.
  </p>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<p>
  Press <slab-keyboard-shortcut keys="?"></slab-keyboard-shortcut> for help.
</p>

<script type="module">
  const shortcut = document.querySelector('slab-keyboard-shortcut');

  shortcut.addEventListener('shortcut', () => {
    document.querySelector('#help').showModal();
  });
</script>
```

</slab-tabs-panel>

</slab-tabs>

## In a Command Palette

Put one in each [Option](../listbox/) of a [Command Palette](../command-palette/) to list each command's keys beside it. Pressing them chooses that Option whether the palette is open or not. Open, it closes with the Option's `value` as `returnValue`, as a click would. Closed, it sets `returnValue` and sends "close" without opening, so one "close" handler runs every command. A shortcut in the button that opens the palette opens it.

```html
<button type="button" id="commands">
  Commands
  <slab-keyboard-shortcut keys="Mod+K"></slab-keyboard-shortcut>
</button>

<slab-command-palette label="Commands" placeholder="Type a command">
  <slab-option value="new-file">
    New file
    <slab-keyboard-shortcut keys="Mod+Alt+N"></slab-keyboard-shortcut>
  </slab-option>
  <slab-option value="settings">
    Settings
    <slab-keyboard-shortcut keys="Mod+,"></slab-keyboard-shortcut>
  </slab-option>
</slab-command-palette>

<script type="module">
  const palette = document.querySelector('slab-command-palette');

  document.querySelector('#commands').addEventListener('click', () => {
    palette.showModal();
  });

  palette.addEventListener('close', () => {
    if (palette.returnValue) {
      run(palette.returnValue);
    }
  });
</script>
```

The Option keeps its name and its `text` for filtering, and gets the keys as `aria-keyshortcuts`.

## Keyboard

| Key        | What it does                                                                   |
| ---------- | ------------------------------------------------------------------------------ |
| Its `keys` | Sends "shortcut", then clicks its control, or focuses it if it's a text field. |
