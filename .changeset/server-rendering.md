---
'slab-elements': minor
---

Every element can be rendered on a server with [Lit's server rendering](https://lit.dev/docs/ssr/overview/), so there's something to see before your JavaScript loads. It's optional, and nothing changes if you don't use it.

- Once its module loads, an element renders again in place of what the server sent, before the browser paints. What someone typed, checked or opened in the meantime is kept, with their focus, and is dispatched as "input" and "change".
- You don't need Lit's hydration module for Slab. A page that loads it for other Lit elements works too.
- [Server rendering](https://slab-elements.dev/server-rendering/) covers Node.js, Next.js and Astro, and what to know before the JavaScript loads.
