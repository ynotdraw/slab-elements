---
'slab-elements': patch
---

Fixes Calendar and the date pickers throwing "Invalid time value" for a `value`, `min` or `max` with a month or day that doesn't exist, such as "2026-13-45". It's ignored, as February 30th already was. Removing the `value` of a Calendar with `range` no longer throws either.
