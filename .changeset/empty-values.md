---
'slab-elements': patch
---

Fixes elements that threw when a framework set a value to `null` or `undefined`, or when the attribute was removed. It's taken as empty now: `value` in Color Area, Color Picker, Color Slider, Color Swatch Picker, Color Wheel, Pin Input and Tags Input, `swatches` in Color Picker and Color Swatch Picker, and `formatOptions` in Number.
