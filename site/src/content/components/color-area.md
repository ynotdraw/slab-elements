---
title: Color Area
group: Form
element: '<input type=range>'
tags: [slab-color-area]
summary: "A two-dimensional area for a color's saturation and brightness, one of the parts of a color picker of your own."
example: |
  <div class="stack">
    <slab-styled-color-area data-color="stain" label="Stain" value="#8a5a3c"></slab-styled-color-area>
    <slab-styled-color-slider data-color="stain" label="Hue" value="#8a5a3c"></slab-styled-color-slider>
  </div>
usage: |
  <slab-color-area label="Fill" name="fill" value="#3399ff"></slab-color-area>
---

Color Area is the square at the heart of [Color Picker](../color-picker/), on its own, for a picker laid out your way. Put it beside a hue [Color Slider](../color-slider/) or a [Color Wheel](../color-wheel/), and [Color Swatch Picker](../color-swatch-picker/), and hand the color from one to the next as it changes.

Its thumb holds a visually hidden range input, named by `label`. It's what has focus and what a screenreader reads, which lets screenreaders on phones adjust it with a swipe up or down. Its value is the saturation, and its value text reads both, "Saturation 60%, Brightness 100%", which `saturation-label` and `brightness-label`, or `colorAreaSaturation` and `colorAreaBrightness` in `registerStrings()`, word. A second input for the brightness, "Fill Brightness", is left out of the tab order, since the arrow keys already change both. Give the area a size, since its thumb is placed in it. The form gets `value` under `name`.

Since the thumb isn't focused itself, it can't match `:focus-visible`. Style its focus ring through `::part(focus-visible)`, which it has while an input's focus is visible.

## Make a color picker of your own

Each part's `value` is the whole color, as a hex code, so the parts share one color. Listen for "input" on each, and set the others' `value` from it. A gray has no hue, so a hue slider on a gray moves without changing `value`. Each part keeps its hue apart from `value`, as `hue`, so set `hue` along with it.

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

export function FillPicker() {
  const [color, setColor] = useState({ hue: 210, value: '#3399ff' });

  // `hue` goes along with `value`, since a gray's `value` can't say it.
  function onInput(event) {
    setColor({ hue: event.target.hue, value: event.target.value });
  }

  return (
    <>
      <slab-color-area
        hue={color.hue}
        label="Fill"
        oninput={onInput}
        value={color.value}
      ></slab-color-area>
      <slab-color-slider
        hue={color.hue}
        label="Hue"
        name="fill"
        oninput={onInput}
        value={color.value}
      ></slab-color-slider>
    </>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
@state()
private color = { hue: 210, value: '#3399ff' };

// `hue` goes along with `value`, since a gray's `value` can't say it.
#onInput = (event: Event) => {
  const { hue, value } = event.target as ColorArea | ColorSlider;
  this.color = { hue, value };
};

render() {
  return html`
    <slab-color-area
      label="Fill"
      .hue=${this.color.hue}
      .value=${this.color.value}
      @input=${this.#onInput}
    ></slab-color-area>
    <slab-color-slider
      label="Hue"
      name="fill"
      .hue=${this.color.hue}
      .value=${this.color.value}
      @input=${this.#onInput}
    ></slab-color-slider>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
import { ref } from 'vue';

const color = ref({ hue: 210, value: '#3399ff' });

// `hue` goes along with `value`, since a gray's `value` can't say it.
function onInput(event) {
  color.value = { hue: event.target.hue, value: event.target.value };
}
</script>

<template>
  <slab-color-area
    label="Fill"
    :hue="color.hue"
    :value="color.value"
    @input="onInput"
  ></slab-color-area>
  <slab-color-slider
    label="Hue"
    name="fill"
    :hue="color.hue"
    :value="color.value"
    @input="onInput"
  ></slab-color-slider>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  let color = $state({ hue: 210, value: '#3399ff' });

  // `hue` goes along with `value`, since a gray's `value` can't say it.
  function oninput(event) {
    color = { hue: event.target.hue, value: event.target.value };
  }
</script>

<slab-color-area label="Fill" hue={color.hue} value={color.value} {oninput}
></slab-color-area>
<slab-color-slider
  label="Hue"
  name="fill"
  hue={color.hue}
  value={color.value}
  {oninput}
></slab-color-slider>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';

export class FillPicker extends Component {
  @tracked color = { hue: 210, value: '#3399ff' };

  // `hue` goes along with `value`, since a gray's `value` can't say it.
  onInput = (event) => {
    this.color = { hue: event.target.hue, value: event.target.value };
  };

  <template>
    <slab-color-area
      label="Fill"
      hue={{this.color.hue}}
      value={{this.color.value}}
      {{on "input" this.onInput}}
    ></slab-color-area>
    <slab-color-slider
      label="Hue"
      name="fill"
      hue={{this.color.hue}}
      value={{this.color.value}}
      {{on "input" this.onInput}}
    ></slab-color-slider>
  </template>
}
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-color-area label="Fill" value="#3399ff"></slab-color-area>
<slab-color-slider label="Hue" name="fill" value="#3399ff"></slab-color-slider>

<script type="module">
  const parts = document.querySelectorAll('slab-color-area, slab-color-slider');

  // `hue` goes along with `value`, since a gray's `value` can't say it.
  for (const part of parts) {
    part.addEventListener('input', () => {
      for (const other of parts) {
        if (other !== part) {
          other.value = part.value;
          other.hue = part.hue;
        }
      }
    });
  }
</script>
```

</slab-tabs-panel>

</slab-tabs>

## Keyboard

| Key                | What it does                        |
| ------------------ | ----------------------------------- |
| Left, Right        | Steps saturation the way it points. |
| Down, Up           | Steps brightness.                   |
| Page Up, Page Down | Steps brightness by 10.             |
| Home, End          | Moves saturation to 0 or 100.       |
