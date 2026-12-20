---
title: Color Slider
group: Form
element: '<input type=range>'
apg:
  name: 'Slider'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/slider/'
tags: [slab-color-slider]
summary: 'A slider for one channel of a color, its hue, saturation, brightness or alpha, one of the parts of a color picker of your own.'
example: |
  <div class="stack">
    <slab-styled-color-slider data-color="glaze" label="Hue" value="#3f6f8a"></slab-styled-color-slider>
    <slab-styled-color-slider data-color="glaze" label="Saturation" channel="saturation" value="#3f6f8a"></slab-styled-color-slider>
    <slab-styled-color-slider data-color="glaze" label="Brightness" channel="brightness" value="#3f6f8a"></slab-styled-color-slider>
    <slab-styled-color-slider data-color="glaze" label="Alpha" channel="alpha" value="#3f6f8a"></slab-styled-color-slider>
  </div>
usage: |
  <slab-color-slider label="Hue" name="fill" value="#3399ff"></slab-color-slider>
---

Color Slider is one of [Color Picker](../color-picker/)'s sliders on its own, for a picker laid out your way. `channel` is the channel it changes: "hue", the default, "saturation", "brightness" or "alpha". Its `value` is the whole color, as a hex code, so hand it from one part to the next as it changes, as [Color Area](../color-area/#make-a-color-picker-of-your-own) shows. A gray has no hue, so on a gray, a hue slider moves without changing `value`. It still dispatches "input" and "change", and its `hue` is where it moved to, so set the other parts' `hue` along with their `value`.

Its thumb holds a visually hidden range input, named by `label`. It's what has focus and what a screenreader reads, which lets screenreaders on phones adjust it with a swipe up or down. A hue reads in degrees, "210°", and the other channels as percentages. Give the track a size, since its thumb is placed along it. The track runs through the channel's colors, from the start of `--color-slider-stops` to its end, and runs the other way right to left. The form gets `value` under `name`.

Since the thumb isn't focused itself, it can't match `:focus-visible`. Style its focus ring through `::part(focus-visible)`, which it has while its input's focus is visible.

## Keyboard

| Key                | What it does                                         |
| ------------------ | ---------------------------------------------------- |
| Left, Right        | Steps it by one, moving the thumb the way it points. |
| Down, Up           | Steps it by one.                                     |
| Page Up, Page Down | Steps it by a tenth.                                 |
| Home, End          | Moves it to either end.                              |
