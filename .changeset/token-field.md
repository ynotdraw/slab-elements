---
'slab-elements': minor
---

Adds Token Field, `<slab-token-field>`: a textarea whose text holds tokens, such as @mentions and /commands. Typing a trigger, "@" unless `triggers` says otherwise, at the start of a word opens a listbox of its Options, filtered by what's typed after it, and Enter, Tab or a click puts the Option in the text as a token. A token is whole: Backspace and Delete remove all of it, the arrow keys step over it, and undo brings it back. `value` is the text, tokens and all, and `tokens` lists each token's text, start and value. With `token-name`, each token's value is submitted as its own entry. Listen for "search", with `query` and `trigger`, to load Options from a server, and set `busy` while they load. Style the box through `::part(field)` and each token through `::part(token)`, which is drawn behind its text.
