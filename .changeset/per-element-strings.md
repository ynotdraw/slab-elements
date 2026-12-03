---
'slab-elements': patch
---

Each element now bundles only its own English strings, rather than every element's, which takes up to about 1 KB, gzipped, off an app, however many elements it imports. `registerStrings()` and the `Strings` type are unchanged.
