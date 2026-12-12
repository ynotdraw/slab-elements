---
title: Marquee
group: Disclosure
element: '[role=marquee] + <button>'
tags: [slab-marquee]
summary: 'A row of logos or headlines that moves across in a seamless loop, pauses for the pointer and focus, and has a button to stop it.'
example: |
  <slab-styled-marquee label="Site news">
    <span>Level 3 slab poured</span>
    <span>Crane inspection Thursday</span>
    <span>Rebar delivery at 7:00</span>
    <span>Seven days of curing before it takes a load</span>
  </slab-styled-marquee>
usage: |
  <slab-marquee label="Sponsors">
    <img alt="Acme" src="acme.svg" />
    <img alt="Globex" src="globex.svg" />
  </slab-marquee>
---

What's slotted moves toward the inline start, so leftward in a left-to-right page and rightward in a right-to-left one. Set `orientation="vertical"` to move it upward, and `reverse` to move it the other way. `speed` is how fast, in pixels a second, and 50 when unset.

What's slotted is copied as many times as it takes to fill the marquee, so the loop never has a gap. The copies are put in its light DOM, after what's slotted, so your page's styles apply to them as they do to the original. Screenreaders read the original once and skip the copies, and anything focusable in a copy is taken out of the tab sequence, though it can still be clicked. Change what's slotted and it's copied again.

Give it an `inline-size`, or a `block-size` when it's vertical. Space the items with a `gap` on `::part(track)`, so the last item and the first of the next copy are as far apart as the rest.

## Stopping it

Moving content that runs for more than five seconds needs a way to stop it, so a button before the marquee stops and starts it. Its text is "Stop scrolling" while it moves and "Start scrolling" while it's stopped. Set `stop-label` and `start-label` to change them, and slot an icon into `stop-icon` and `start-icon` to show one in their place. The label stays the button's name. `stop()` and `start()` do the same from code, as they do a native `<marquee>`, and it matches `:state(stopped)` while it's stopped and `:state(running)` while it moves.

It starts out stopped when the user prefers reduced motion, and the button starts it.

It pauses while the pointer is over it, and while something in it that was clicked is focused, and carries on when they leave. A keyboard user who tabs into it gets it back where it started, so what they focus is what's slotted, scrolled into view, rather than wherever the loop had taken it.

## Keyboard

| Key          | What it does                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------- |
| Tab          | Moves to its button, then to what's focusable in what's slotted, which puts it back at the start. |
| Enter, Space | On the button, stops it or starts it.                                                             |
