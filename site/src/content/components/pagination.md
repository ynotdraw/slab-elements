---
title: Pagination
group: Navigation
element: '<nav> + <button>s'
tags: [slab-pagination]
summary: "Buttons for moving between pages, with an ellipsis for the ones it doesn't show."
example: |
  <slab-styled-pagination label="Pour log" page="5" total="12"></slab-styled-pagination>
usage: |
  <slab-pagination page="1" total="20"></slab-pagination>
---

When it dispatches "change", read the new `page` and navigate.

## Icons in the buttons

The previous and next buttons read "Previous" and "Next", or what `previous-label` and `next-label` say. Slot icons into `previous-icon` and `next-icon` to show them instead of the text. The buttons are still named by their labels, so leave the icons without names of their own:

```html
<slab-pagination total="20">
  <svg slot="previous-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
  <svg slot="next-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
</slab-pagination>
```
