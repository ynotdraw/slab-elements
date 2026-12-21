---
title: Carousel
group: Disclosure
element: 'CSS scroll snap + <button>s'
apg:
  name: 'Carousel'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/carousel/'
tags: [slab-carousel]
summary: 'Slides one after another that swipe and snap with CSS, with Previous, Next and a marker per slide.'
example: |
  <slab-styled-carousel label="Pour day">
    <div>
      <strong>Forms</strong>
      <p>Set and braced by 6 a.m. Check the grade stakes before the truck backs in.</p>
    </div>
    <div>
      <strong>Pour</strong>
      <p>38 cubic yards of 4,000 psi, placed from the northeast corner.</p>
    </div>
    <div>
      <strong>Finish</strong>
      <p>Bull float, edge, then a broom finish across the slope.</p>
    </div>
    <div>
      <strong>Cure</strong>
      <p>Keep it wet for seven days before it takes a load.</p>
    </div>
  </slab-styled-carousel>
usage: |
  <slab-carousel label="Featured">
    <figure>…</figure>
    <figure>…</figure>
    <figure>…</figure>
  </slab-carousel>
---

Each child is a slide. The sliding and snapping are CSS scroll snap, which every browser has, so swiping and scrolling work without a script. The buttons are real `<button>`s rather than Chromium's `::scroll-button()` and `::scroll-marker`, so they're named and styled the same way in every browser. Set `autoplay` only when rotation is worth the interruption: it pauses while the carousel is hovered, stops once focus moves into it, doesn't start under reduced motion, and its first button stops and starts it.

## Icons in the buttons

The buttons read "Previous slide", "Next slide" and, with `autoplay`, "Stop slide rotation" or "Start slide rotation". Slot icons into `previous-icon`, `next-icon`, `stop-icon` and `start-icon` to show them instead of the text. Each button is still named by its `*-label`, so leave the icons without names of their own. Only the rotation button's current icon shows, so a pause icon shows while the slides rotate and a play icon while they're stopped. Elements with a `slot` aren't slides:

```html
<slab-carousel label="Pours" autoplay>
  <img alt="…" src="…" />
  <img alt="…" src="…" />
  <svg slot="previous-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
  <svg slot="next-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
  <svg slot="stop-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
  <svg slot="start-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
</slab-carousel>
```

## Keyboard

| Key          | What it does                                                                                                   |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| Tab          | Moves through the rotation button, Previous, Next, the slides and the markers. Slides out of view are skipped. |
| Enter, Space | Presses the focused button.                                                                                    |
| Left, Right  | Scrolls the focused slides to the previous or next slide.                                                      |
