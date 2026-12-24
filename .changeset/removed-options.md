---
'slab-elements': patch
---

Fixes Radio Group and Checkbox Group still submitting a Radio's or Checkbox's value after it was removed. Its value goes with it now, as a native radio's or checkbox's does, and `required` is checked again.
