---
'slab-elements': minor
---

Adds Highlight, `<slab-highlight>`: text with each match of `query` in a native `<mark>`, such as what's typed into a search in each of its results. It matches the way a browser's find bar does, ignoring case and accents in the language of the nearest `lang` and marking every match, and `match-case`, `match-diacritics` and `whole-words` make it stricter. `matchCount` says how many there are.

The text is the element's own text content, so it's there before Slab loads and still names the Option, link or cell it's in. Style the matches with `::part(mark)`.
