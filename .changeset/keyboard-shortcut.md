---
'slab-elements': minor
---

Adds Keyboard Shortcut, `<slab-keyboard-shortcut>`: keys that press a button, follow a link, open a `<summary>`, choose an Option or focus a field from anywhere on the page, as `accesskey` does. Put it inside what it presses or point at it with `for`, and write `keys` the way `aria-keyshortcuts` is written, such as `Control+Shift+P`, with `Mod` for Command on Apple devices and Control elsewhere.

It shows the keys the platform's way, ⌘K on a Mac and Ctrl+K elsewhere, and gives its control them as `aria-keyshortcuts`. A key without Control, Alt or Meta doesn't run while someone's typing, and only shortcuts inside an open modal run. It sends a cancelable "shortcut" first, so you can do something else.

Command Palette now sends "run" from an Option when it's chosen, by a click, Enter or a Keyboard Shortcut in the Option, so a "run" handler reads the command from `event.target.value`. A shortcut runs its Option whether the palette is open or not. Open, the palette closes with the Option's `value` as `returnValue`, as before. Closed, it stays closed and sends only "run", so use "run" rather than "close" to run commands once your Options have shortcuts.
