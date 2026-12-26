---
title: Disclosure
group: Disclosure
element: '<details>'
apg:
  name: 'Disclosure'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/'
tags: [slab-disclosure]
summary: "Show and hide content behind a summary. It's a native `<details>` with a few extras."
example: |
  <slab-styled-disclosure label="Why keep it wet?" open>
    Concrete cures by reacting with water, not by drying. A slab that dries
    too soon is weaker and cracks.
  </slab-styled-disclosure>
usage: |
  <slab-disclosure label="Shipping">
    Orders ship within two business days.
  </slab-disclosure>
---

Set `heading-level` to make the label a heading of that level, so screenreader users can jump between Disclosures by heading. The heading goes inside the `<summary>`, since a `<summary>` must be the first thing in a `<details>`. Most screenreaders read it as a heading there, but a few read only the `<summary>`'s button.

For more than text in the label, such as a count or a second, smaller line, put it in the `label` slot. It shows in place of `label`, and its text is the accessible name. When it has no text, as an icon on its own doesn't, `label` is the name. Clicking anywhere on it toggles the Disclosure, so keep links and buttons out of it.

```html
<slab-disclosure label="Closed, 12">
  <span slot="label">Closed <small>12</small></span>
  …
</slab-disclosure>
```

## Keyboard

| Key          | What it does                             |
| ------------ | ---------------------------------------- |
| Enter, Space | Opens or closes it, as on a `<summary>`. |
