---
title: QR Code
group: Data
element: '<svg role=img>'
tags: [slab-qr-code]
summary: 'A QR code for a phone to scan, such as a link to open, drawn as an SVG and named for what it holds.'
example: |
  <figure class="stack" style="margin: 0">
    <slab-styled-qr-code value="https://slab-elements.dev/components/qr-code/"></slab-styled-qr-code>
    <figcaption>Scan for this page on your phone</figcaption>
  </figure>
usage: |
  <slab-qr-code value="https://slab-elements.dev"></slab-qr-code>
---

Set `value` to what it holds, most often a URL, and it's drawn as an SVG image of dark modules, one path for all of them, at the smallest size that holds it. It grows as the value does. A value of only digits, or only capital letters, digits and a few symbols, takes fewer modules than other text, which is encoded as UTF-8. It holds at most 2,953 bytes, and a longer value throws a `RangeError`.

`error-correction` says how much of it can be damaged and still scan: about 7% at "low", 15% at "medium", which is the default, 25% at "quartile" and 30% at "high". Higher levels take more modules for the same value, so use "high" only when something covers part of it, such as a logo over the middle.

Scanners find a code by the light border around it, its quiet zone, so it draws one four modules wide, as the standard says. Set `quiet-zone` to 0 when your design draws that border itself, such as with padding of the same color.

## Accessibility

It's an image named "QR code: " and its value, so a screenreader reads what it holds to someone who can't scan it, such as "QR code: https://slab-elements.dev". Set `label` to name it something else, such as what it opens. A code is a way to get a link onto a phone, not the only one, so put the link on the page too.

## Styling

The SVG has no size of its own, so it's as wide as what it's in. Size it through `::part(image)`, and color the modules with `fill` through `::part(modules)`. Keep it dark modules on a light background, in a dark theme too: many scanners can't read a code whose colors are the other way around. `forced-color-adjust: none` keeps those colors in forced colors.

```css
slab-qr-code {
  display: inline-block;
  inline-size: 10rem;
}

slab-qr-code::part(image) {
  background-color: white;
  display: block;
  forced-color-adjust: none;
  inline-size: 100%;
}

slab-qr-code::part(modules) {
  fill: black;
}
```
