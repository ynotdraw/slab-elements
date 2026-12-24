---
title: Navigation Tree
group: Navigation
element: '<nav> + <a> + <button aria-expanded>'
apg:
  name: 'Disclosure Navigation Menu'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/'
tags: [slab-navigation-tree, slab-navigation-tree-item]
summary: "A sidebar's navigation: nested links that expand and collapse, with the current page marked. It's the APG's disclosure navigation, not a tree."
example: |
  <slab-styled-navigation-tree label="Docs">
    <slab-styled-navigation-tree-item href="#start">Get started</slab-styled-navigation-tree-item>

    <slab-styled-navigation-tree-item href="#pouring">
      Pouring
      <slab-styled-navigation-tree-item href="#forms">Forms</slab-styled-navigation-tree-item>
      <slab-styled-navigation-tree-item href="#rebar" current>Rebar</slab-styled-navigation-tree-item>
      <slab-styled-navigation-tree-item href="#curing">Curing</slab-styled-navigation-tree-item>
    </slab-styled-navigation-tree-item>

    <slab-styled-navigation-tree-item>
      Finishing
      <slab-styled-navigation-tree-item href="#troweling">Troweling</slab-styled-navigation-tree-item>
      <slab-styled-navigation-tree-item href="#sealing">Sealing</slab-styled-navigation-tree-item>
    </slab-styled-navigation-tree-item>

    <slab-styled-navigation-tree-item href="#releases">Releases</slab-styled-navigation-tree-item>
  </slab-styled-navigation-tree>
usage: |
  <slab-navigation-tree label="Docs">
    <slab-navigation-tree-item href="/start/">Get started</slab-navigation-tree-item>

    <slab-navigation-tree-item href="/components/">
      Components
      <slab-navigation-tree-item href="/components/button/" current>Button</slab-navigation-tree-item>
      <slab-navigation-tree-item href="/components/dialog/">Dialog</slab-navigation-tree-item>
    </slab-navigation-tree-item>

    <slab-navigation-tree-item>
      Guides
      <slab-navigation-tree-item href="/guides/forms/">Forms</slab-navigation-tree-item>
    </slab-navigation-tree-item>
  </slab-navigation-tree>
---

Each Navigation Tree Item with an `href` is a link. One with Navigation Tree Items in it gets a button beside its link that shows and hides them, named by the item's text, so a screenreader reads "Pouring, link" and then "Pouring, button, collapsed". An item without an `href` is only a heading for its children: its label is the button, as a `<summary>` is, so clicking it expands and collapses them. Each item, at every level, gets an `<li>` of its own, so the lists are lists.

It isn't a [Tree](/components/tree/). A `[role=tree]` is for picking items, like files, and tells a screenreader user to expect only the arrow keys. Here the links are links, the buttons are buttons with `aria-expanded`, and Tab goes through all of them in order. The arrow keys are a shortcut on top of that.

## The current page

Mark the item for the page the user is on `current`. Its link gets `aria-current="page"`, and the items it's in are expanded, so it can be seen. They match `:state(current-ancestor)` whether they're expanded or not, so a design can show the way to the current page while they're collapsed. The current item matches `:state(current)`.

A site rendered on the server sets `current` in its markup. In an app with a client-side router, set `current` on the item whose `href` is the route, and unset it on the one that was.

## Icons

The button beside a link shows a marker, ▸ while collapsed and ▾ while expanded, through `::part(marker)`. Slot an icon into `toggle-icon` in its place. The button is still named by the item's text.

```html
<slab-navigation-tree-item href="/components/">
  Components
  <svg slot="toggle-icon" aria-hidden="true"><!-- A chevron --></svg>
  <slab-navigation-tree-item href="/components/button/"
    >Button</slab-navigation-tree-item
  >
</slab-navigation-tree-item>
```

## Expanding and collapsing

Each item dispatches "toggle" as it expands or collapses, a `ToggleEvent` like a native `<details>` element's that bubbles to the Navigation Tree, for keeping which are expanded from page to page. Set `expanded` to expand one from code.

## Keyboard

| Key          | What it does                                                                                 |
| ------------ | -------------------------------------------------------------------------------------------- |
| Tab          | Moves through the links and buttons in order, including an expanded item's children.         |
| Enter, Space | On an item's button, expands or collapses it.                                                |
| Up, Down     | Moves to the link, or button, of the row above or below, through the items that can be seen. |
| Home, End    | Moves to the first or last row.                                                              |
| Right        | Expands a collapsed item, or moves to the first child of an expanded one.                    |
| Left         | Collapses an expanded item, or moves to the item it's in.                                    |

Left and Right are swapped when text runs right to left.
