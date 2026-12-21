---
title: Color Wheel
group: Form
element: '<input type=range>'
apg:
  name: 'Slider'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/slider/'
tags: [slab-color-wheel]
summary: "A ring of hues to pick a color's hue from, one of the parts of a color picker of your own."
example: |
  <div class="stack">
    <slab-styled-color-wheel data-color="tile" label="Hue" value="#c2603a"></slab-styled-color-wheel>
    <slab-styled-color-area data-color="tile" label="Tile" value="#c2603a"></slab-styled-color-area>
  </div>
usage: |
  <slab-color-wheel label="Hue" name="fill" value="#3399ff"></slab-color-wheel>
---

Color Wheel picks a hue around a ring, with red at the top and the hues going around clockwise. It's a hue [Color Slider](../color-slider/) bent into a circle, for a picker laid out your way. Put it beside a [Color Area](../color-area/) for the saturation and brightness, and hand the color from one to the next as it changes, as Color Area [shows](../color-area/#make-a-color-picker-of-your-own). Its `value` is the whole color, as a hex code. A gray has no hue, so on a gray, the wheel turns without changing `value`. It still dispatches "input" and "change", and its `hue` is where it turned to, so set the other parts' `hue` along with their `value`.

Its thumb holds a visually hidden range input from 0 to 359, named by `label`, which reads in degrees, "210°". It's what has focus and what a screenreader reads, which lets screenreaders on phones adjust it with a swipe up or down. Give the wheel an inline size, and it's as tall as it's wide. The ring is `--color-wheel-thickness` thick, 1.5rem unless you set it, and the thumb is centered on it. Press anywhere on the wheel, in the ring or not, to turn the thumb toward where you pressed. The wheel isn't flipped right to left, since a circle has no start or end. The form gets `value` under `name`.

Since the thumb isn't focused itself, it can't match `:focus-visible`. Style its focus ring through `::part(focus-visible)`, which it has while its input's focus is visible.

## Keyboard

| Key                | What it does                                               |
| ------------------ | ---------------------------------------------------------- |
| Right, Up          | Turns it clockwise by a degree, past 359 back to 0.        |
| Left, Down         | Turns it counterclockwise by a degree, past 0 back to 359. |
| Page Up, Page Down | Turns it by 36 degrees.                                    |
| Home, End          | Turns it to 0 or 359.                                      |
