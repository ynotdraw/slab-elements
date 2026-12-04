---
'slab-elements': patch
---

Toast is announced by VoiceOver in Safari. Safari's VoiceOver doesn't announce content slotted into a live region, so in Safari, and every browser on iOS, `show()` now also announces the toast's text itself. Nothing changes in other browsers, and there's nothing to update.
