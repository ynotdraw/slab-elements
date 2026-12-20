---
title: Checkbox
group: Form
element: '<input type=checkbox>'
apg:
  name: 'Checkbox'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/'
tags: [slab-checkbox]
summary: 'A checkbox built on the native one, with an indeterminate state and form validation.'
example: |
  <div class="stack">
    <slab-styled-checkbox label="Call 811 before digging" checked></slab-styled-checkbox>
    <slab-styled-checkbox label="Order the pump truck"></slab-styled-checkbox>
    <slab-styled-checkbox label="Some of the crew is confirmed" data-indeterminate></slab-styled-checkbox>
  </div>
usage: |
  <slab-checkbox label="I agree to the terms" name="terms" required></slab-checkbox>
---

## Keyboard

| Key   | What it does           |
| ----- | ---------------------- |
| Space | Checks or unchecks it. |
