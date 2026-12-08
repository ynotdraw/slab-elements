---
'slab-elements': patch
---

Dialog, Alert Dialog, Drawer and Command Palette: `close()` now sets `open` to `false` right away, rather than when "close" fires a task later. So `show()` or `showModal()` called right after `close()` opens it again, as it does with a native `<dialog>`, instead of doing nothing. As natively, "toggle" now comes before "close" when `close()` closes it.
