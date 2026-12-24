---
'slab-elements': patch
---

Setting a value or position before the items it names are there now works. `values` on Checkbox Group, and `value` and `values` on Toggle Group, apply to the ones added later, as they do in Radio Group and Listbox. `index` on Carousel and Tour is kept until there are slides or steps.

A Carousel that's first rendered while it's hidden, such as in a Tabs Panel, shows its current slide once it's shown.
