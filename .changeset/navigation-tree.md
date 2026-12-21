---
'slab-elements': minor
---

Adds Navigation Tree, `<slab-navigation-tree>` and `<slab-navigation-tree-item>`: a sidebar's navigation of nested links that expand and collapse. It's a `<nav>` of nested lists, the APG's disclosure navigation rather than a `[role=tree]`, so the links are links, the buttons are buttons with `aria-expanded`, and Tab goes through them. Up, Down, Home, End, Left and Right are shortcuts on top of Tab.

Give an item an `href` and it's a link, with a button beside it when it has items of its own. Without one, its label is the button. Mark the item for the page the user is on `current`: its link gets `aria-current="page"`, and the items it's in expand and match `:state(current-ancestor)`. Items dispatch "toggle" as they expand and collapse, and an icon slotted into `toggle-icon` replaces the marker.
