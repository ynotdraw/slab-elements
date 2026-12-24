---
'slab-elements': patch
---

Fixes what elements lost when they were moved to another place in the page, as sorting or a framework's portal does. A Carousel stays on its slide and keeps rotating, an open Toast is still dismissed after its `duration`, and an open Navigation Menu Item still closes on a click outside it.

A Toast that's dismissed or removed right after `show()`, before it's appeared, now stays hidden.
