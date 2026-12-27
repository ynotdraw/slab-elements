---
'slab-elements': minor
---

Every element can be rendered on a server with [Lit's server rendering](https://lit.dev/docs/ssr/overview/), so there's something to see before your JavaScript loads. It's optional, and its code is a separate import, so a page that doesn't use it barely grows: about 0.3 KB in all.

- Once its module loads, an element renders again in place of what the server sent, before the browser paints.
- Import `slab-elements/server-rendering.js` before your elements to keep what someone typed, checked or opened in the meantime, with their focus. It's dispatched as "input" and "change", which a listener added in the same script hears.
- You don't need Lit's hydration module for Slab. A page that loads it for other Lit elements works too.
- [Server rendering](https://slab-elements.dev/server-rendering/) covers Node.js, Next.js and Astro, and what to know before the JavaScript loads.
