---
'slab-elements': minor
---

Adds Image Crop, `<slab-image-crop>`: an image with an area on it to crop to. `src`, `alt` and `crossorigin` are the image's, as on a native `<img>`, and it dispatches "load" and "error" as one does. Drag the area to move it and its edges and corners to resize it, or use the keyboard: the area and each edge hold a visually hidden range input, named "Crop area", "Top edge" and so on, which the arrow keys, Page Up, Page Down, Home and End move. `aspect-ratio`, such as "1" or "16 / 9", keeps the area to that shape.

`crop` is the area as a `DOMRectReadOnly` in the image's own pixels, and setting it moves the area. It dispatches "input" as the user moves or resizes the area and "change" when they let go. `toCanvas()` draws what's in the area onto a new `<canvas>` at the image's own resolution, for `toBlob()` or `toDataURL()`.
