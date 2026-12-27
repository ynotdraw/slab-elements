---
'slab-elements': minor
---

Lightbox slides can opt out of zooming with `data-zoom="none"`, for a video, a PDF or a page of text. While one is the current slide:

- The zoom buttons are disabled, and the keys pressed in it and the gestures on it are its own. A swipe still moves to the next slide.
- One that's taller than the stage scrolls, including with Up, Down, Page Up and Page Down. Its frame has a `scrollable` part.
- Screenreaders hear its `aria-label` or `title` when the user moves to it, not everything in it.
