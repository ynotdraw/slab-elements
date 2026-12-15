---
'slab-elements': minor
---

Adds QR Code, `<slab-qr-code>`: set `value`, such as a URL, and it's drawn as an SVG image for a phone to scan, at the smallest size that holds it. `error-correction` takes "low", "medium" (the default), "quartile" or "high", and `quiet-zone` sets the light border scanners need, 4 modules by default. It's an image named "QR code: " and its value, so a screenreader reads what it holds, and `label` names it something else. Style it through `::part(image)` and `::part(modules)`.
