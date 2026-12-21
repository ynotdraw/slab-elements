---
'slab-elements': minor
---

Adds Message Log, `<slab-message-log>`: a chat or assistant conversation, built on the `log` role, that stays scrolled to the newest message and announces each one you add. Each child is a message, oldest first. It stays at the end as messages are added or grow, such as a reply streamed in a word at a time, as long as the user is there. Once they scroll up, it stays where they left it, and a button appears that takes them back to the newest message, as does `scrollToEnd()`. It matches `:state(at-end)` while it's at the end.

Set `busy` while a reply is still arriving, so a screenreader reads it once it's whole. Name the button with `latest-label`, or slot an icon into `latest-icon`. In Safari, where VoiceOver doesn't read what's slotted into a live region, it announces new messages itself.
