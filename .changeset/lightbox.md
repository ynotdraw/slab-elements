---
'slab-elements': minor
---

Adds Lightbox, `<slab-lightbox>`: a full-screen image viewer built on Dialog. Each child is an image. Open it with `showModal()`, after setting `index` to the image to start on. It shows one image at a time, with Previous and Next, a counter, and zoom and close buttons, and `loop` wraps from one end to the other.

Swipe, scroll or press the arrow keys to move between images, which snap into place with CSS scroll snap. Zoom with the buttons, the + and - keys, a double tap or double click, a pinch, or Ctrl and the wheel, up to `max-zoom`, and pan what's zoomed by dragging, the wheel or the arrow keys. It dispatches "change" when the user moves to another image and "zoomchange" when they zoom. Name the buttons with `previous-label`, `next-label`, `zoom-in-label`, `zoom-out-label` and `close-label`, or slot icons into `previous-icon`, `next-icon`, `zoom-in-icon`, `zoom-out-icon` and `close-icon`.
