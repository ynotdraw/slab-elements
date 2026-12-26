---
'slab-elements': minor
---

Drawer has a `--drawer-offset` custom property on `::part(dialog)`, which is how far it is from all the way open. When you cancel "cancel" after a swipe to run a closing animation of your own, start the animation from it so the drawer doesn't jump back open first.
