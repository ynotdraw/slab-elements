---
'slab-elements': patch
---

Command Palette's result count and its `empty` slot's text are announced by VoiceOver in Safari again. They're now announced from the palette's input, inside its modal dialog, rather than from the host. That also keeps them inside the dialog in browsers without `ariaNotify()`, where everything outside it is inert. There's nothing to update.
