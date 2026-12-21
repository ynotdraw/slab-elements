---
title: Range Slider
group: Form
element: '<input type=range>'
apg:
  name: 'Slider (Multi-Thumb)'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/'
tags: [slab-range-slider]
summary: 'A two-thumb slider for picking a range, with a thumb at each end that can meet but not pass the other.'
example: |
  <slab-styled-range-slider label="Slump" max="7" min="2" step="0.5" start-value="3" end-value="5">
    <span slot="description">Inches. Most slabs pour between 3 and 5.</span>
  </slab-styled-range-slider>
usage: |
  <slab-range-slider label="Price" name="price" min="0" max="500" start-value="100" end-value="300"></slab-range-slider>
---

Each thumb is named by `label` and then its own label, "Minimum" and "Maximum" unless you set `start-label` and `end-label`, so a screenreader reads "Price Minimum". The form gets two entries under `name`, the start and then the end. Give the track a size, since the thumbs and the range between them are placed along it.

Inside each thumb is a visually hidden range input. It's what has focus and what a screenreader reads, which lets screenreaders on phones adjust a thumb with a swipe up or down. Since the thumb itself isn't focused, it can't match `:focus-visible`. Style its focus ring through `::part(focus-visible)`, which the thumb has while its input's focus is visible.

Screenreaders read each thumb's value as a bare number. When it means more than that, set `formatValue` to a function of the value, such as `` (value) => `$${value}` ``, and they'll read what it returns instead.

Its range is always in bounds, so it's never invalid on its own. For a rule of your own, such as a minimum width, call `setCustomValidity()` with a message. It shows in `::part(validity-message)`, and the host matches `:state(error)`, once validity is reported, as on [Text Field](../text-field/): when focus leaves the slider, when its form is submitted, or on `reportValidity()`.

`stepUp()` and `stepDown()` step a thumb by `step` from code, as a range input's do, such as for buttons beside the slider. Pass "start" or "end" after the count to pick the thumb, as in `stepUp(1, 'end')`. Without one, they step the thumb that has focus, or the start thumb when neither does. A thumb is kept to `min` or `max` and to the other thumb, and neither method dispatches "input" or "change".

## Keyboard

| Key                   | What it does                                                                                   |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| Left, Down, Right, Up | Steps the focused thumb down or up by `step`. Left and Right move it the way the arrow points. |
| Page Up, Page Down    | Steps it by a tenth of the range.                                                              |
| Home, End             | Moves it as far as it can go: to `min` or `max`, or to the other thumb.                        |
