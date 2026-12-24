---
title: Floating Panel
group: Overlays
element: '<dialog>'
tags: [slab-floating-panel]
summary: 'A non-modal dialog that floats over the page like a window, moved by its title bar and resized from its corner, with a pointer or the arrow keys.'
example: |
  <button class="styled-button" type="button" data-show="floating-panel-example">Pour checklist</button>

  <slab-styled-floating-panel id="floating-panel-example" label="Pour checklist">
    <p>Lot 14, Friday at 7 AM.</p>
    <ul>
      <li>Forms set and braced</li>
      <li>Rebar chaired at 2 inches</li>
      <li>Vapor barrier lapped 6 inches</li>
      <li>Pump booked for 6:30</li>
    </ul>

    <form method="dialog">
      <button class="styled-button">Done</button>
    </form>
  </slab-styled-floating-panel>
usage: |
  <slab-floating-panel label="Notes">
    …

    <form method="dialog">
      <button>Close</button>
    </form>
  </slab-floating-panel>
---

A window that stays open beside what someone's working on, such as notes, a
checklist, a chat or a property inspector. It's a [Dialog](../dialog/), opened
non-modally, so the page behind it stays usable: there's no backdrop, no focus
trap, and nothing is made inert. Open it with `show()` or `open`, close it with
`close()` or a `<form method="dialog">`, and listen for "toggle" and "close",
as on a `<dialog>`. Escape closes it while focus is in it, unless `closedby` is
"none". That takes a browser that supports `closedby`, which Safari does from
27.3, so give it a button that closes it too.

```js
document.querySelector('slab-floating-panel').show();
```

## Moving and resizing

Drag its label, its title bar, to move it. A press on something in the label,
such as a button, is left to that. The move handle, `::part(move-handle)`,
moves it too, and is how a keyboard does: focus it, and the arrow keys move it
10 pixels, or 50 with Shift.

The resize handle, `::part(resize-handle)`, resizes it from its bottom corner
on the inline end, the bottom right, or the bottom left in a right-to-left
page. Drag it, or focus it and press the arrow keys. Both handles are buttons,
so neither needs a pointer, as WCAG's
[Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)
asks for.

It's kept inside the viewport as it's moved and resized, and moved back in when
the viewport shrinks. Its styles' `min-inline-size`, `max-inline-size`,
`min-block-size` and `max-block-size` on `::part(dialog)` still bound a resize,
so give it a minimum that keeps its content usable.

While a pointer moves or resizes it, it's `:state(moving)` or
`:state(resizing)`, for a grabbing cursor or a bigger shadow.

```css
slab-floating-panel:state(moving)::part(label) {
  cursor: grabbing;
}
```

## Where it is and how big

Until it's moved, it's wherever its styles put it, and its size is theirs until
it's resized. Put it in a corner with `::part(dialog)`:

```css
slab-floating-panel::part(dialog) {
  block-size: 18rem;
  inline-size: 22rem;
  inset: auto 2rem 2rem auto;
  margin: 0;
}
```

Once it's moved or resized, `x` and `y` are where its top left corner is, and
`width` and `height` are its size, in pixels from the viewport's top left.
They're set on the `<dialog>` as important inline styles, so they win over the
page's. Set them to put it somewhere, or to put it back where someone left it.
The attributes are where it starts, and the properties are where it is now, as
`value` is on an `<input>`.

"positionchange" and "sizechange" are dispatched when someone finishes moving
or resizing it: when a pointer is let go of, and on each arrow key. Setting the
properties doesn't dispatch them. Save where it is on each, to open it there
next time:

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
const saved = JSON.parse(localStorage.getItem('notes') ?? '{}');

export function Notes() {
  function onChange(event) {
    const { x, y, width, height } = event.target;

    localStorage.setItem('notes', JSON.stringify({ x, y, width, height }));
  }

  return (
    <slab-floating-panel
      label="Notes"
      {...saved}
      onpositionchange={onChange}
      onsizechange={onChange}
    >
      …
    </slab-floating-panel>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
#saved = JSON.parse(localStorage.getItem('notes') ?? '{}');

#onChange(event: Event) {
  const { x, y, width, height } =
    event.target as HTMLElementTagNameMap['slab-floating-panel'];

  localStorage.setItem('notes', JSON.stringify({ x, y, width, height }));
}

render() {
  return html`
    <slab-floating-panel
      label="Notes"
      .x=${this.#saved.x}
      .y=${this.#saved.y}
      .width=${this.#saved.width}
      .height=${this.#saved.height}
      @positionchange=${this.#onChange}
      @sizechange=${this.#onChange}
    >
      …
    </slab-floating-panel>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
const saved = JSON.parse(localStorage.getItem('notes') ?? '{}');

function onChange(event) {
  const { x, y, width, height } = event.target;

  localStorage.setItem('notes', JSON.stringify({ x, y, width, height }));
}
</script>

<template>
  <slab-floating-panel
    label="Notes"
    v-bind.prop="saved"
    @positionchange="onChange"
    @sizechange="onChange"
  >
    …
  </slab-floating-panel>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  const saved = JSON.parse(localStorage.getItem('notes') ?? '{}');

  function onchange(event) {
    const { x, y, width, height } = event.target;

    localStorage.setItem('notes', JSON.stringify({ x, y, width, height }));
  }
</script>

<slab-floating-panel
  label="Notes"
  {...saved}
  onpositionchange={onchange}
  onsizechange={onchange}
>
  …
</slab-floating-panel>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import { on } from '@ember/modifier';

const saved = JSON.parse(localStorage.getItem('notes') ?? '{}');

function onChange(event) {
  const { x, y, width, height } = event.target;

  localStorage.setItem('notes', JSON.stringify({ x, y, width, height }));
}

<template>
  <slab-floating-panel
    label="Notes"
    x={{saved.x}}
    y={{saved.y}}
    width={{saved.width}}
    height={{saved.height}}
    {{on "positionchange" onChange}}
    {{on "sizechange" onChange}}
  >
    …
  </slab-floating-panel>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-floating-panel label="Notes">…</slab-floating-panel>

<script type="module">
  const panel = document.querySelector('slab-floating-panel');

  Object.assign(panel, JSON.parse(localStorage.getItem('notes') ?? '{}'));

  function onChange() {
    const { x, y, width, height } = panel;

    localStorage.setItem('notes', JSON.stringify({ x, y, width, height }));
  }

  panel.addEventListener('positionchange', onChange);
  panel.addEventListener('sizechange', onChange);
</script>
```

</slab-tabs-panel>

</slab-tabs>

## Icons in the handles

The handles read "Move" and "Resize", or what `move-label` and `resize-label`
say. Slot icons into `move-icon` and `resize-icon` to show them instead, such
as a grip and diagonal lines. Each handle is still named by its label, so leave
the icons without names of their own:

```html
<slab-floating-panel label="Notes">
  <svg slot="move-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
  <svg slot="resize-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
  …
</slab-floating-panel>
```

Where the handles go is up to their parts. The move handle comes right after
the label and before what's slotted, and the resize handle after it, so Tab
reaches them in that order.

## Modal or not

It's non-modal, as a floating panel is, but it's a Dialog, so `showModal()`
opens it as a modal, with a backdrop and the rest of the page inert, and it
still moves and resizes. A dialog someone has to answer before going on is
usually better as a [Dialog](../dialog/) or an
[Alert Dialog](../alert-dialog/).

## Keyboard

| Key                | What it does                                                                                                   |
| ------------------ | -------------------------------------------------------------------------------------------------------------- |
| Arrow keys         | On the move handle, moves it 10 pixels. On the resize handle, resizes it 10 pixels from its bottom end corner. |
| Shift + arrow keys | The same, 50 pixels at a time.                                                                                 |
| Tab                | Moves through the move handle, what's in it, and the resize handle, and on to the page.                        |
| Escape             | While focus is in it, closes it, unless `closedby` is "none". Safari needs 27.3 or later.                      |

Focus moves into it when it opens, to what's `autofocus` or the first thing
that takes focus, and goes back to where it was when it closes.

## Accessibility

It's a `<dialog>` named by its `label`, and it isn't modal, so the rest of the
page stays reachable. Each handle is a button, named by its text, and
described by instructions that say the arrow keys move or resize it. Give the
handles' names in another language with `move-label` and `resize-label`, and
the instructions with `instructions-label`, or register a translation with
`registerStrings()`.
