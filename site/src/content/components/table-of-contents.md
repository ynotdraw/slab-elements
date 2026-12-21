---
title: Table of Contents
group: Navigation
element: '<nav> + <ol>'
tags: [slab-table-of-contents]
summary: 'An "On this page" list of links to the sections of a page, nested by their headings, that marks the one being read as the page scrolls.'
example: |
  <div style="display: grid; gap: 1.5rem; grid-template-columns: minmax(9rem, 12rem) 1fr; inline-size: 100%">
    <slab-styled-table-of-contents label="Pour plan">
      <a href="#toc-excavation">Excavation</a>
      <a href="#toc-footings">Footings</a>
      <a href="#toc-rebar">Rebar</a>
      <a href="#toc-inspection">Inspection</a>
      <a href="#toc-pour">Pour</a>
      <a href="#toc-curing">Curing</a>
    </slab-styled-table-of-contents>
    <div aria-label="Pour plan" role="region" style="block-size: 16rem; overflow-y: auto" tabindex="0">
      <h3 id="toc-excavation">Excavation</h3>
      <p>Dig to the frost line, then level and compact the base. Anything soft comes out and is replaced with crushed stone, rolled in lifts of six inches.</p>
      <p>Keep the trench dry. Water left standing overnight softens the base, and the inspector will ask for it to be dug out again.</p>
      <h3 id="toc-footings">Footings</h3>
      <p>Form the footings twice as wide as the walls they carry, and at least a foot deep.</p>
      <h4 id="toc-rebar">Rebar</h4>
      <p>Two runs of number 4 bar, on chairs so they sit three inches off the ground, lapped 24 inches at every splice and tied at every crossing.</p>
      <h4 id="toc-inspection">Inspection</h4>
      <p>Book it a day ahead. The inspector checks the depth, the width and the bar before anything is poured.</p>
      <h3 id="toc-pour">Pour</h3>
      <p>Order 4,000 psi with a four-inch slump. Pour in one go, vibrate as you go and screed it flat.</p>
      <h3 id="toc-curing">Curing</h3>
      <p>Keep it wet for seven days before it takes a load.</p>
    </div>
  </div>
usage: |
  <slab-table-of-contents>
    <a href="#install">Install</a>
    <a href="#npm">npm</a>
    <a href="#cdn">CDN</a>
    <a href="#usage">Usage</a>
  </slab-table-of-contents>
---

Slot a link to each section of the page, in order, as you'd write them in any list of links. Table of Contents puts them in an `<ol>` in a `<nav>`, named "On this page" unless you set `label`, and nests each link under the one before it when its section's heading is a lower level, such as an `<h3>` after an `<h2>`, so the list follows the page's outline. The level comes from the heading the link goes to, or the first heading in the section it goes to, so a link to a `<section>` works too. Without JavaScript, the links are still links.

As the page scrolls, the link to the section being read gets `aria-current="true"`, and it dispatches "currentchange". `current` is that link, or `null` when there isn't one.

## Which section is current

A section is current from the moment its top reaches the top of the page, which is where following its link puts it, until the next one's does. It takes `scroll-padding-top` and `scroll-margin-top` into account, as following a link does, so a page with a sticky header that sets `scroll-padding-top` gets the right section without anything else. Before any section reaches the top, the first one in view is current.

The last sections of a page are often too short to reach the top. Once the page is scrolled to its end, the section the URL points to is current, if it's in view, so following any link marks it. Otherwise it's the last one in view.

The sections can also sit in a scroller of their own, as the example's do, and it follows that scroller.

## CSS scroll spying

Chromium can follow sections on its own now, with CSS's `scroll-target-group`. A link in a group whose section is current matches `:target-current`. Table of Contents sets `scroll-target-group: auto` on its list, so where that's supported you can style the current link either way:

```css
slab-table-of-contents a:target-current {
  font-weight: 600;
}
```

It's a progressive enhancement, not what the component is built on. CSS can style the current link but can't tell a screenreader which one it is, and Firefox and Safari don't support it yet. So the component still sets `aria-current="true"` in every browser, and that's the one to style if you want it to look the same everywhere. The two don't always agree, either. Chromium moves on to a section a little before its top reaches the top of the page, and at the end of the page it doesn't look at the URL.

Where it does help is before the component's JavaScript loads, or if it never does. The list is only built once it runs, so for that you set the group on the element yourself:

```css
slab-table-of-contents {
  scroll-target-group: auto;
}
```

Then Chromium marks the current link from the first paint, and the component takes over with `aria-current` once it's defined.

## Accessibility

It's a navigation landmark with a list of links, as a table of contents written by hand would be, so screenreaders list it with the page's landmarks and say how many links it has and how they're nested. The current link's `aria-current="true"` has screenreaders read it as "current". Name it with `label` if "On this page" doesn't say what it is, or if the page has more than one.

## Styling

The links are yours, so style them as you would any link, or through `::slotted(a)` in a subclass, and `[aria-current="true"]` for the current one. Each link's list item is `::part(item)`, and the current link's is `::part(current)` as well. The list is `::part(list)`, and the lists of links to sections within a section are `::part(sublist)`, for indenting them. The lists keep their numbers and indent until your styles take them off.

In a sidebar beside a long page, `position: sticky` keeps it in view as the page scrolls.
