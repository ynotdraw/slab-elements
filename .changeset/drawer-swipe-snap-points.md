---
'slab-elements': minor
---

Drawer can be swiped closed and rest at snap points, so it works as a bottom sheet. Set `swipe-direction` to the way it slides away, such as "down" for one on the bottom edge. A swipe let go of far enough, or flicked, asks it to close, as Escape does, so "cancel" can still keep it open, and `closedby="none"` stops it. Add `snap-points`, such as "10rem 0.5 1", for it to rest partway open, and `snap-point` for the one it opens at. `snapPoint` is the one it's at, and "snappointchange" says when a swipe moves it. It's `:state(swiping)` while it's swiped. Nothing changes for a Drawer without `swipe-direction`.
