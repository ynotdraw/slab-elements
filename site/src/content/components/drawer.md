---
title: Drawer
group: Overlays
element: '<dialog>'
apg:
  name: 'Dialog (Modal)'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/'
tags: [slab-drawer]
summary: 'A dialog for a side panel. Non-modal by default, so the page behind it stays usable, or modal through `showModal()`.'
example: |
  <button class="styled-button" type="button" data-open="drawer-example">Site details</button>
  <button class="styled-button" type="button" data-show-modal="drawer-example">Site details, as a modal</button>
  <button class="styled-button" type="button" data-show-modal="drawer-sheet-example">Site details, as a bottom sheet</button>

  <slab-styled-drawer id="drawer-example" label="Lot 14">
    <p>14 Alder Lane. A 1,600 square foot slab, 4 inches thick, on a gravel base.</p>
    <p>Poured Friday. Curing until the 23rd.</p>

    <form method="dialog">
      <button class="styled-button">Close</button>
    </form>
  </slab-styled-drawer>

  <slab-styled-drawer id="drawer-sheet-example" label="Lot 14" snap-points="10rem 1" swipe-direction="down">
    <p>14 Alder Lane. A 1,600 square foot slab, 4 inches thick, on a gravel base.</p>
    <p>Poured Friday. Curing until the 23rd.</p>

    <form method="dialog">
      <button class="styled-button">Close</button>
    </form>
  </slab-styled-drawer>
usage: |
  <slab-drawer label="Filters">
    …

    <form method="dialog">
      <button>Done</button>
    </form>
  </slab-drawer>
---

## Modal or not

Setting `open`, or calling `show()`, opens it non-modally, and the page behind
it stays usable. Calling `showModal()` opens it as a modal, the way it opens a
`<dialog>`: there's a backdrop, focus stays inside, and the rest of the page is
inert until it closes. Try both above.

```js
const drawer = document.querySelector('slab-drawer');

drawer.show(); // The page behind it stays usable.
drawer.showModal(); // The rest of the page goes inert.
```

With `modal`, setting `open` opens it as a modal too, for a framework that
binds `open`.

```html
<slab-drawer label="Filters" modal open>…</slab-drawer>
```

Style a modal one's backdrop through `::part(dialog)::backdrop`, and match one
or the other with `::part(dialog):modal` and `::part(dialog):not(:modal)`.

## Swipe and snap points

With `swipe-direction`, a drawer can be swiped closed the way it slides away,
as a bottom sheet is: "down" for one on the bottom edge, or "up", "left" or
"right". Let go of far enough, or flicked, it asks to close, as Escape does, so
"cancel" comes first and can keep it open. Otherwise it goes back.
`closedby="none"` keeps a swipe from closing it too.

```html
<slab-drawer label="Filters" swipe-direction="down">…</slab-drawer>
```

A swipe starts anywhere in it but a form field, and it follows the pointer by
its `translate`, so a design that sets `translate` on `::part(dialog)` moves it
instead. Ease it into place with a transition on `translate`, and turn that off
while it's `:state(swiping)`, so it keeps up with the pointer. On a touchscreen,
the browser keeps the touches across the swipe, to scroll and zoom with. Put
content that scrolls along the swipe in an element of its own, which scrolls
rather than swipes.

```css
slab-drawer::part(dialog) {
  transition: translate 200ms ease-out;
}

slab-drawer:state(swiping)::part(dialog) {
  transition: none;
}
```

With a transition, a drawer that's swiped closed goes on from where it was let
go of. To close it with a keyframe animation instead, cancel "cancel", run the
animation, and call `close()` when it's done. The drawer goes back as soon as
"cancel" is canceled, so start the animation from `--drawer-offset`, which is
how far it was from all the way open when it was let go of. It's in pixels, and
negative for a drawer that's swiped "left" or "up", as `translate` is.

```css
slab-drawer[data-leaving]::part(dialog) {
  animation: leave 400ms ease-in forwards;
}

@keyframes leave {
  from {
    translate: 0 var(--drawer-offset, 0);
  }

  to {
    translate: 0 100%;
  }
}
```

```js
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');

drawer.addEventListener('cancel', (event) => {
  // Closes at once for someone who asks for less motion.
  if (lessMotion.matches) {
    return;
  }

  event.preventDefault();
  drawer.dataset.leaving = '';

  setTimeout(() => {
    drawer.close();
    delete drawer.dataset.leaving;
  }, 400);
});
```

With `snap-points` as well, it rests partway open, as a sheet that peeks up
from the bottom does, and a swipe moves it from one to the next. Each is how
much of it shows: a fraction of the viewport like "0.5", a length in "px" or
"rem", or a percentage of the viewport. It opens at `snap-point`, or the first,
and goes back to it each time it closes. `snapPoint` is the one it's at, and
setting it moves it there. A swipe to another dispatches "snappointchange".
Swiped short of the first, or flicked past it, it closes.

```html
<slab-drawer
  label="Directions"
  snap-point="10rem"
  snap-points="10rem 0.5 1"
  swipe-direction="down"
>
  …
</slab-drawer>
```

When focus moves to something that's past the edge of the viewport, it opens
all the way, so someone on a keyboard never ends up somewhere they can't see.
When what it would focus as it opens is past the edge, as a sheet's Close
button often is, it focuses itself instead, so it still peeks. Tab moves on
from there. Give something that shows `autofocus` to focus that instead.
Swiping isn't the only way to close it or open it further, since not everyone
can drag. Give it a close button, and a button that sets `snapPoint`, as
WCAG's [Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)
asks for.

## Keyboard

| Key    | What it does                                                                                       |
| ------ | -------------------------------------------------------------------------------------------------- |
| Escape | Closes the drawer, unless `closedby` is "none".                                                    |
| Tab    | Moves focus on through the drawer and out to the page. When it's modal, focus stays in the drawer. |
