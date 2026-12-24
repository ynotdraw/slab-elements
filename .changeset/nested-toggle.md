---
'slab-elements': patch
---

Closing a Disclosure, Tree Item, Navigation Tree Item or anything else that dispatches a bubbling "toggle" no longer closes the Disclosure it's inside, or has the Popover it's inside dispatch a "toggle" of its own. A file input dismissed inside a Dialog no longer has the Dialog dispatch "cancel" either.
