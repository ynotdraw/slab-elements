---
'slab-elements': minor
---

Adds Signature Pad, `<slab-signature-pad>`: a pad to sign with a mouse, a pen or a finger. It's a form control, whose `value` is the drawing as a PNG data URL, submitted under `name`, and an empty string while nothing's drawn, so `required` works as it does on a native control. `strokes` is the drawing as points, for saving a signature and drawing it again, and `toDataURL()` and `toBlob()` draw it in another format, as a native canvas's do. `clear()` clears it, as its Clear button does.

The ink is the pad's `color`, `--signature-pad-ink-width` wide. Its `readonly`, `disabled` and validity work as they do on Slab's other form controls, and it matches `:state(empty)` and `:state(drawing)`. Signing can't be done with a keyboard, which WCAG allows for a signature, so offer another way to sign beside it, such as a field to type a name in.
