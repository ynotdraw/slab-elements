---
title: Signature Pad
group: Form
element: '[role=application] + <canvas>'
tags: [slab-signature-pad]
summary: 'A pad to sign with a mouse, a pen or a finger. Its form gets the signature as a PNG, and you get the strokes back to draw it again.'
example: |
  <slab-styled-signature-pad label="Inspector's signature" name="signature" required>
    <span slot="description">Sign above the line with a mouse, a pen or a finger.</span>
  </slab-styled-signature-pad>
usage: |
  <slab-signature-pad label="Signature" name="signature" required></slab-signature-pad>
---

There's no native element for a signature, so Signature Pad draws on a `<canvas>` and is a form control of its own. Its `value` is the drawing as a PNG data URL, "data:image/png;base64,…", and that's what its form submits under `name`. It's an empty string while nothing's drawn, so `required` makes it invalid until something is. `toDataURL()` and `toBlob()` draw it in another format, such as "image/jpeg", as a native canvas's do.

Give the pad a size through `::part(pad)`, since the drawing fills it. The ink is the pad's `color`, `--signature-pad-ink-width` wide, on a transparent background, and the PNG is drawn the same way. So a pad inked white in a dark theme gives a white signature. It's drawn at the screen's resolution, and again whenever the pad changes size.

Each stroke dispatches "input" and then "change" once the pointer lifts, as does the Clear button, which clears the drawing. `clear()` clears it from code without them, as setting a native control's value does. The host is `:state(empty)` while nothing's drawn and `:state(drawing)` while a stroke is.

## Save a signature and draw it again

`strokes` is the drawing as points rather than an image: a list of strokes, each a list of `{ x, y }` in CSS pixels from the pad's top left. Keep it, as JSON, to draw the signature again later, or to undo the last stroke. Setting `strokes` draws them, and the form's value with them. With `readonly`, the drawing can't be changed, and the pad has no Clear button.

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

export function Signature({ saved }) {
  const [strokes, setStrokes] = useState(saved ?? []);

  function onChange(event) {
    setStrokes(event.target.strokes);
  }

  function onUndo() {
    setStrokes(strokes.slice(0, -1));
  }

  return (
    <>
      <slab-signature-pad
        label="Signature"
        name="signature"
        onchange={onChange}
        strokes={strokes}
      ></slab-signature-pad>
      <button type="button" onClick={onUndo}>
        Undo
      </button>
    </>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
@property({ attribute: false })
strokes: SignaturePadStroke[] = [];

#onChange = (event: Event) => {
  this.strokes = (event.target as SignaturePad).strokes;
};

#onUndo = () => {
  this.strokes = this.strokes.slice(0, -1);
};

render() {
  return html`
    <slab-signature-pad
      label="Signature"
      name="signature"
      .strokes=${this.strokes}
      @change=${this.#onChange}
    ></slab-signature-pad>
    <button type="button" @click=${this.#onUndo}>Undo</button>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
import { ref } from 'vue';

const props = defineProps(['saved']);
const strokes = ref(props.saved ?? []);

function onChange(event) {
  strokes.value = event.target.strokes;
}

function onUndo() {
  strokes.value = strokes.value.slice(0, -1);
}
</script>

<template>
  <slab-signature-pad
    label="Signature"
    name="signature"
    :strokes="strokes"
    @change="onChange"
  ></slab-signature-pad>
  <button type="button" @click="onUndo">Undo</button>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  let { saved = [] } = $props();
  let strokes = $state(saved);

  function onchange(event) {
    strokes = event.target.strokes;
  }

  function onUndo() {
    strokes = strokes.slice(0, -1);
  }
</script>

<slab-signature-pad label="Signature" name="signature" {strokes} {onchange}
></slab-signature-pad>
<button type="button" onclick={onUndo}>Undo</button>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';

export class Signature extends Component {
  @tracked strokes = this.args.saved ?? [];

  onChange = (event) => {
    this.strokes = event.target.strokes;
  };

  onUndo = () => {
    this.strokes = this.strokes.slice(0, -1);
  };

  <template>
    <slab-signature-pad
      label="Signature"
      name="signature"
      strokes={{this.strokes}}
      {{on "change" this.onChange}}
    ></slab-signature-pad>
    <button type="button" {{on "click" this.onUndo}}>Undo</button>
  </template>
}
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-signature-pad label="Signature" name="signature"></slab-signature-pad>
<button type="button" id="undo">Undo</button>

<script type="module">
  const pad = document.querySelector('slab-signature-pad');
  const saved = localStorage.getItem('signature');

  if (saved) {
    pad.strokes = JSON.parse(saved);
  }

  pad.addEventListener('change', () => {
    localStorage.setItem('signature', JSON.stringify(pad.strokes));
  });

  document.querySelector('#undo').addEventListener('click', () => {
    pad.strokes = pad.strokes.slice(0, -1);
  });
</script>
```

</slab-tabs-panel>

</slab-tabs>

## Offer another way to sign

Signing depends on the path the pointer takes, which [WCAG exempts](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) from working with a keyboard alone. Someone who can't draw still needs a way to sign, so put another beside the pad, such as a field to type their name in, and accept either.

The pad itself still takes focus, so a screenreader finds it, and so a form can focus it when it's required and empty. It's an application named by `label`, the only role that says "draw here", and its description says whether it's signed, "Empty" or "Signed", which `empty-label` and `signed-label`, or `signaturePadEmpty` and `signaturePadSigned` in `registerStrings()`, word. In Safari its name has that and the description in it too, since VoiceOver doesn't read an application's description there. Its Clear button is named by `clear-label`, "Clear signature", and takes an icon in its place in the `clear-icon` slot. It's disabled while there's nothing to clear, and once it clears the pad, focus moves to the pad.

## Keyboard

| Key          | What it does                                                        |
| ------------ | ------------------------------------------------------------------- |
| Tab          | Moves to the pad, then to the Clear button while there's a drawing. |
| Enter, Space | Clears the drawing, on the Clear button.                            |
