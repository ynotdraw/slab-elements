---
'slab-elements': patch
---

Date Time Field and Date Time Picker render many times faster. Without `time-zones`, the time zone select renders the current time zone first, and the others once the browser is idle or the select is about to be used. So the select doesn't change width when they arrive, it's now as wide as the current time zone rather than the longest, in browsers that support `field-sizing`. For the width it had, set `field-sizing: fixed` on `::part(time-zone)`.
