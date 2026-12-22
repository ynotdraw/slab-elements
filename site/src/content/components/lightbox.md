---
title: Lightbox
group: Overlays
element: '<dialog>'
apg:
  name: 'Dialog (Modal)'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/'
tags: [slab-lightbox]
summary: 'A full-screen image viewer that opens over the page, one image at a time, with swipe, zoom and pan by pointer, pinch, wheel or keyboard.'
example: |
  <div class="lightbox-thumbnails">
    <button type="button" data-show-modal="lightbox-example" data-index="0">
      <img alt="Rebar tied over a gravel base, inside wooden forms" src="/examples/image-compare-before.svg" width="640" height="360" />
    </button>
    <button type="button" data-show-modal="lightbox-example" data-index="1">
      <img alt="The finished slab, broom finished and cut into six panels" src="/examples/image-compare-after.svg" width="640" height="360" />
    </button>
    <button type="button" data-show-modal="lightbox-example" data-index="2">
      <img alt="A tower crane against the sky at dusk" src="/examples/crane-at-dusk.svg" width="1200" height="800" />
    </button>
  </div>

  <slab-styled-lightbox id="lightbox-example" label="Lot 14">
    <img alt="Rebar tied over a gravel base, inside wooden forms" src="/examples/image-compare-before.svg" width="640" height="360" />
    <img alt="The finished slab, broom finished and cut into six panels" src="/examples/image-compare-after.svg" width="640" height="360" />
    <img alt="A tower crane against the sky at dusk" src="/examples/crane-at-dusk.svg" width="1200" height="800" />
  </slab-styled-lightbox>
usage: |
  <slab-lightbox label="Photos">
    <img alt="…" src="…" />
    <img alt="…" src="…" />
    <img alt="…" src="…" />
  </slab-lightbox>
---

Each child is an image, usually an `<img>` or a `<figure>` with a caption. Lightbox is a [Dialog](../dialog/), so open it with `showModal()`, which traps focus and makes the rest of the page inert, and close it with `close()`, Escape, or its close button. Set `index` first to open it on the image that was clicked. `label` names it.

```js
const lightbox = document.querySelector('slab-lightbox');

for (const [index, thumbnail] of thumbnails.entries()) {
  thumbnail.addEventListener('click', () => {
    lightbox.index = index;
    lightbox.showModal();
  });
}
```

The images sit side by side in a scroll snap container, one per screen, so a swipe or a scroll moves to the next one and snaps it into place, and Previous, Next and the arrow keys scroll there smoothly unless the user prefers reduced motion. Only the current image can be reached: the others are `inert`, so focus and a screenreader skip them, and an image with `loading="lazy"` loads as it scrolls near. The current image is a group named "2 of 3" and so on, which the counter shows too. Set `slideLabel` to word it differently.

Like [Carousel](../carousel/), Previous and Next stop at either end unless `loop` is set, and "change" is dispatched when the user moves to another image.

## Zooming and panning

Zoom with the zoom buttons, the + and - keys, a double tap or double click on the image, a pinch, or the wheel with Ctrl, which is how a trackpad's pinch arrives. A double tap or a pinch zooms in where it is, so what's under the finger stays there. While zoomed, a drag, the wheel and the arrow keys pan the image instead of moving to the next one, and it stops at its edges.

`zoom` is how far in it is, from 1, where the image fits, to `max-zoom`, which is 4 unless you set it. Set `max-zoom="1"` to turn zooming off. "zoomchange" is dispatched when the user zooms. Moving to another image or closing zooms back out to 1.

Lightbox fits each image to its stage, without cropping it, and does the moving and scaling. The size is yours: the styled one fills the viewport. Moving between images is the browser's own scrolling. Your styles can animate zooming by putting a `transition` on `::part(image)`, except while it matches `:state(dragging)`, so the image follows the finger exactly while it's panned or pinched:

```css
@media (prefers-reduced-motion: no-preference) {
  slab-lightbox:not(:state(dragging))::part(image) {
    transition: transform 250ms ease-out;
  }
}
```

## Icons in the buttons

The buttons read "Previous image", "Next image", "Zoom in", "Zoom out" and "Close". Slot icons into `previous-icon`, `next-icon`, `zoom-in-icon`, `zoom-out-icon` and `close-icon` to show them instead of the text. Each button is still named by its `*-label`, so leave the icons without names of their own. Elements with a `slot` aren't images:

```html
<slab-lightbox label="Photos" close-label="Close photos">
  <img alt="…" src="…" />
  <img alt="…" src="…" />
  <svg slot="close-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
</slab-lightbox>
```

## Keyboard

Focus goes to the close button when it opens, unless something in an image has `autofocus`.

| Key          | What it does                                                           |
| ------------ | ---------------------------------------------------------------------- |
| Tab          | Moves through the zoom buttons, the close button, Previous and Next.   |
| Enter, Space | Presses the focused button.                                            |
| Left, Right  | Moves to the previous or next image. Pans the image while it's zoomed. |
| Up, Down     | Pans the image while it's zoomed.                                      |
| Home, End    | Moves to the first or last image.                                      |
| +, -         | Zooms in or out a step.                                                |
| 0            | Zooms back out to fit.                                                 |
| Escape       | Closes it.                                                             |

The keys are left alone in a field inside an image, such as one in a caption, and with Ctrl, Alt or Command held.
