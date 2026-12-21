---
title: Angle Slider
group: Form
element: '<input type=range>'
apg:
  name: 'Slider'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/slider/'
tags: [slab-angle-slider]
summary: 'A dial to pick an angle from, such as a rotation or the direction of a gradient.'
example: |
  <slab-styled-angle-slider label="Rotation" step="15" value="45">
    <span slot="description">Which way the joints in the slab run.</span>
  </slab-styled-angle-slider>
usage: |
  <slab-angle-slider label="Rotation" name="rotation" value="90"></slab-angle-slider>
---

Angle Slider picks an angle in degrees on a dial, with 0 at the top and the angles going around clockwise. It's a range input bent into a circle, for a rotation, a direction, or a gradient's angle. Its `value` is the angle from 0 up to 360, as a string, as a range input's is, and `valueAsNumber` is the same angle as a number. It snaps to `step`, 1 unless you set it, and it goes around past either end, so 360 is 0 again and -90 is 270. The form gets `value` under `name`.

Its thumb holds a visually hidden range input, named by `label`, which reads in degrees, "45°". It's what has focus and what a screenreader reads, which lets screenreaders on phones adjust it with a swipe up or down. The dial shows the same text in `::part(value-text)`. When the angle means more than its number, set `formatValue` to a function of it, such as one that turns 90 into "East", and that's what's read and shown instead.

Give the dial an inline size, and it's as tall as it's wide. Its needle covers it and turns to the angle around its center, with the thumb at the top of the needle, at the dial's edge, so style the needle as a line or a pointer, and the thumb as a knob. The dial sets `--angle-slider-value`, the angle as a number, for anything else that should turn with it, as in `rotate: calc(var(--angle-slider-value) * 1deg)`. Press anywhere on the dial to turn the thumb toward where you pressed. The dial isn't flipped right to left, since a circle has no start or end.

Since the thumb isn't focused itself, it can't match `:focus-visible`. Style its focus ring through `::part(focus-visible)`, which it has while its input's focus is visible.

`stepUp()` and `stepDown()` turn it by `step` from code, as a range input's do, such as for buttons beside the dial. They go around past either end, and dispatch no "input" or "change". Every angle is valid, so it's never invalid on its own. For a rule of your own, call `setCustomValidity()` with a message, as on [Slider](../slider/).

## Keyboard

| Key                | What it does                                                     |
| ------------------ | ---------------------------------------------------------------- |
| Right, Up          | Turns it clockwise by a step, past the last step back to 0.      |
| Left, Down         | Turns it counterclockwise by a step, past 0 to the last step.    |
| Page Up, Page Down | Turns it by about 36 degrees, the nearest whole number of steps. |
| Home, End          | Turns it to 0 or to the last step before 360.                    |
