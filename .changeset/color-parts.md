---
'slab-elements': minor
---

Adds Color Area, Color Slider, Color Wheel and Color Swatch Picker, the parts of a color picker of your own. Color Area is Color Picker's saturation and brightness square, Color Slider changes one channel, its `hue`, `saturation`, `brightness` or `alpha`, Color Wheel picks a hue around a ring, and Color Swatch Picker picks from `swatches`. Each is a form control whose `value` is the whole color as a hex code, so hand it from one part to the next on "input". Each part with a hue also has a `hue` property, which a gray keeps though its `value` can't say it, so set it along with `value`.
