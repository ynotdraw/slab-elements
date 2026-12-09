---
'slab-elements': minor
---

Buttons that show Slab's own text now take an icon in its place, as Tour's close button does with `close-icon`. Slot an SVG into the button's slot and it replaces the text, while the button stays named by its `*-label` through `aria-label`, so leave the icon without a name of its own. Without an icon, the buttons show their text as before.

- Alert: `dismiss-icon`
- Carousel: `previous-icon`, `next-icon`, and `start-icon` and `stop-icon` for the rotation button, which shows the one for its current state. Children with a `slot` are no longer counted as slides.
- Calendar: `previous-icon` and `next-icon`
- Date Picker, Date Range Picker and Date Time Picker: `button-icon`, plus `previous-icon` and `next-icon`, which they pass to their Calendar
- Pagination: `previous-icon` and `next-icon`
- Password Field: `toggle-icon`. Switch icons with `:state(revealed)`.
- Search Field: `clear-icon`
- Tour: `back-icon`, `next-icon` and `done-icon`, besides `close-icon`
