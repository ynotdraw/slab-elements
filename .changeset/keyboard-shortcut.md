---
'slab-elements': minor
---

Adds Keyboard Shortcut, `<slab-keyboard-shortcut>`: keys that press a button, follow a link, open a `<summary>`, choose an Option or focus a field from anywhere on the page, as `accesskey` does. Put it inside what it presses or point at it with `for`, and write `keys` the way `aria-keyshortcuts` is written, such as `Control+Shift+P`, with `Mod` for Command on Apple devices and Control elsewhere.

It shows the keys the platform's way, ⌘K on a Mac and Ctrl+K elsewhere, and gives its control them as `aria-keyshortcuts`. A key without Control, Alt or Meta doesn't run while someone's typing, and only shortcuts inside an open modal run. It sends a cancelable "shortcut" first, so you can do something else.

Command Palette now runs a Keyboard Shortcut in one of its Options whether it's open or not. Closed, it sets `returnValue` to the Option's `value` and sends "close" without opening, so the same "close" handler runs the command.
