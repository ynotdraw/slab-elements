---
'slab-elements': patch
---

Each element now bundles only its own English strings, rather than every element's, so an app that imports a few elements ships about 1 KB less for each, gzipped. `registerStrings()` and the `Strings` type are unchanged.
