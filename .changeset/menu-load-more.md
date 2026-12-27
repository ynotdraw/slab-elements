---
'slab-elements': minor
---

Menu can load its Menu Items as it opens, or more of them as they're scrolled to. It dispatches "loadmore" while it's open, when the end of its Menu Items is in view. Set `busy` while you load, and what's in the new `loading` slot shows at the end. When it opens empty, it moves to the first Menu Item once they're in. Unlike other components' "loadmore", Menu's doesn't bubble, so a Menu never hears its submenus'.
