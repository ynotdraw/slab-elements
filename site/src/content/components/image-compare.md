---
title: Image Compare
group: Disclosure
element: '<input type=range>'
apg:
  name: 'Slider'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/slider/'
tags: [slab-image-compare]
summary: "Two images laid over each other, with a divider that's dragged, or moved with the keyboard, to compare before and after."
example: |
  <slab-styled-image-compare label="Slab, before and after the pour" style="max-inline-size: 40rem">
    <img slot="before" alt="Rebar tied over a gravel base, inside wooden forms" src="/examples/image-compare-before.svg" width="640" height="360" />
    <img slot="after" alt="The finished slab, broom finished and cut into six panels" src="/examples/image-compare-after.svg" width="640" height="360" />
    <svg slot="handle" aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4 2 8l4 4M10 4l4 4-4 4" /></svg>
  </slab-styled-image-compare>
usage: |
  <slab-image-compare label="Kitchen, before and after">
    <img slot="before" alt="…" src="…" />
    <img slot="after" alt="…" src="…" />
  </slab-image-compare>
---

The "before" slot shows on the divider's inline start side, on the left unless the page is right-to-left, and the "after" slot on its end side. They're laid over each other and fill it, so use two images of the same size, or the same aspect ratio. Slot anything else, such as two versions of a chart or a design, the same way.

`value` is where the divider is, as a percentage of the way across, and it starts in the middle. Pressing anywhere on the comparison moves the divider there, and dragging moves it along. On a touchscreen, a swipe across it drags the divider and a swipe along it scrolls the page. It dispatches "input" as the divider moves and "change" when it stops, as a range input does. Set `orientation` to "horizontal" for a divider that moves up and down, with "before" above it and "after" below.

The divider is as small as what's in it until it's styled, so give `::part(divider)` a size and a color. Its `handle` part is in its middle, with a `handle` slot for an icon, such as two arrows. Both images stay readable to screenreaders, so give each its own `alt`.

Inside the divider is a visually hidden range input. It's what has focus and what a screenreader reads, as a slider named by `label`, "Divider" in English unless you set it. Name it after what's compared, such as "Kitchen, before and after". A range input lets screenreaders on phones move the divider with a swipe up or down. Since the handle isn't focused itself, it can't match `:focus-visible`. Style its focus ring through `::part(focus-visible)`, which the handle has while the input's focus is visible.

## Keyboard

| Key         | What it does                                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------------ |
| Left, Right | Moves the divider by `step`, the way the arrow points. Up and Down when `orientation` is "horizontal". |
| Home, End   | Moves the divider to the start or the end, showing all of "after" or all of "before".                  |
