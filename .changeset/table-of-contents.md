---
'slab-elements': minor
---

Adds Table of Contents, `<slab-table-of-contents>`: an "On this page" list of the links slotted into it, in an `<ol>` in a `<nav>`. Links to lower-level headings, such as an `<h3>` after an `<h2>`, are nested under the link before them, so the list follows the page's outline.

As the page scrolls, the link to the section being read gets `aria-current="true"` and its item `::part(current)`, and it dispatches "currentchange", with `current` set to that link. It takes `scroll-padding-top` and `scroll-margin-top` into account, follows sections in a scroller of their own, and once the page is scrolled to its end, marks the section the URL points to. Name it with `label`, "On this page" when unset.

Its list sets `scroll-target-group: auto`, so where CSS scroll spying is supported, which is Chromium today, the current link also matches `:target-current`. That's a progressive enhancement. `aria-current` is set in every browser, so style that for the same look everywhere.
