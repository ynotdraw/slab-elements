---
'slab-elements': minor
---

Adds Angle Slider, `<slab-angle-slider>`: a dial to pick an angle in degrees from, such as a rotation or a gradient's direction, with 0 at the top and the angles going clockwise. It's form-associated and built around a visually hidden native range input, so it has a range input's `value` (a string), `valueAsNumber`, `step`, `stepUp()` and `stepDown()`, and dispatches "input" and "change" as one does. It goes around past either end, so 360 is 0 again and -90 is 270, and the arrow keys, Page Up and Page Down wrap the same way.

Style it through its `dial`, `needle`, `thumb` and `value-text` parts, and `:state(disabled)`, `:state(dragging)` and `:state(error)`. The dial sets `--angle-slider-value` for anything else that should turn with it. Set `formatValue` to say what the angle means, such as "East" for 90, which screenreaders read and the dial shows.
