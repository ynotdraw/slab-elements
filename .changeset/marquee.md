---
'slab-elements': minor
---

Adds Marquee, `<slab-marquee>`: what's slotted, such as logos or headlines, moves across it in a seamless loop. It moves toward the inline start, or upward with `orientation="vertical"`, and the other way with `reverse`, at `speed` pixels a second. It copies what's slotted as many times as fill it, into its light DOM so your styles apply, hidden from screenreaders and out of the tab sequence.

It's built on the `marquee` role. It pauses while the pointer is over it or something in it is focused, and a button before it stops and starts it, as do `stop()` and `start()`, as on a native `<marquee>`. It starts out stopped when the user prefers reduced motion. Name the button with `stop-label` and `start-label`, or slot icons into `stop-icon` and `start-icon`. It matches `:state(running)` and `:state(stopped)`.
