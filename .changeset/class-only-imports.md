---
'slab-elements': minor
---

Every element has a class module beside its registering one, such as `slab-elements/tabs.class.js` beside `slab-elements/tabs.js`. It exports the same class and registers nothing, so you can register the element under a tag of your own, in a scoped custom element registry, or on a page that might load two versions of Slab. A class module registers none of the element's parts either, so register those too. Elements find their parts by class, so any tag names work. Nothing changes for `slab-elements/<name>.js`, which still registers its tag and its parts' tags.

When you subclass an element, import the class from its class module, so the `slab-` tag isn't registered along with yours.

Date Picker and Date Range Picker now render their Calendar from a scoped registry of their own where the browser supports one, so they don't need `slab-calendar` registered globally. In browsers without scoped registries, register Calendar as `slab-calendar` when you use their class modules.

`sideEffects` in package.json now lists the registering modules by name, so bundlers can drop an imported class module that goes unused.
