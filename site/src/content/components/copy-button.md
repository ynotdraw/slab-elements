---
title: Copy Button
group: Form
element: '<button>'
apg:
  name: 'Button'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/button/'
tags: [slab-copy-button]
summary: 'Copy text to the clipboard with a button, and say so once it has.'
example: |
  <div class="stack">
    <pre id="install-command">pnpm add slab-elements</pre>
    <slab-styled-copy-button label="Copy" from="install-command"></slab-styled-copy-button>
  </div>
usage: |
  <div>
    <code id="api-key">sk-live-8f2c</code>
    <slab-copy-button label="Copy key" from="api-key"></slab-copy-button>
  </div>
---

Use `value` for text that isn't on the page, and `from` for text that is, such as a code block or an input. Either way, it's read when the button is pressed. The clipboard is only there in a page served over HTTPS or from localhost, so a copy elsewhere fails, and says so, rather than doing nothing.

The button's name stays its `label` throughout. "Copied" is announced from a status beside it, so a screenreader user hears it without the button changing under them. Show it to everyone else through `:state(copied)`.

For more than text in the button, such as an icon or a second line that says what's copied, use the `label` slot. It shows in place of `label`, and its text is the button's name, so hide an icon from screenreaders with `aria-hidden="true"`. An icon on its own has no text, so the button is named by `label` then. Everything in the slot is part of the button, so keep links and other buttons out of it. Put a space between two lines, or they're read as one word. What you slot is yours to style, `:state(copied)` included.

```html
<slab-copy-button label="Copy link" value="https://example.com/pours/14">
  <span slot="label">
    <svg aria-hidden="true">…</svg>
    Copy link
    <small>example.com/pours/14</small>
  </span>
</slab-copy-button>
```

```css
slab-copy-button:state(copied) svg {
  color: green;
}
```

## Keyboard

| Key          | What it does                         |
| ------------ | ------------------------------------ |
| Enter, Space | Copies the text, as on a `<button>`. |
