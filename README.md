<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/logos/slab-lockup-paper.svg">
  <img src=".github/logos/slab-lockup-ink.svg" alt="Slab" width="300">
</picture>

Headless Web Components · [slab-elements.dev](https://slab-elements.dev)

[![Build status](https://img.shields.io/github/actions/workflow/status/ynotdraw/slab-elements/on-push-branch-main.yml?branch=main)](https://github.com/ynotdraw/slab-elements/actions/workflows/on-push-branch-main.yml?query=branch%3Amain)
[![NPM version](https://img.shields.io/npm/v/slab-elements)](https://www.npmjs.com/package/slab-elements)
[![NPM downloads](https://img.shields.io/npm/dm/slab-elements)](https://www.npmjs.com/package/slab-elements)
[![License](https://img.shields.io/github/license/ynotdraw/slab-elements)](LICENSE)

</div>

Slab handles the hard parts like keyboard and focus, ARIA, forms and events.
How it looks is up to you. Each component is built on the native element it
matches, so a Slab dialog is a `<dialog>` and a switch is a checkbox. You style
it with `::part()` and `:state()`.

[![Four apps built from the same Slab elements: a neon cyberpunk console, a finance dashboard, a pottery class booking form and a pixel-art RPG battle](.github/readme/showcase.png)](https://slab-elements.dev/showcase/)

The four apps above use the same elements, each styled by one stylesheet of
`::part()` and `:state()` selectors. [Try them](https://slab-elements.dev/showcase/).

- **97 components**, from Checkbox and Dialog to Combobox, Calendar, Tree and
  Command Palette.
- **Any framework, or none.** One package works in React, Vue, Svelte, Ember, a
  server-rendered template or a plain HTML file, with types for each.
- **Forms without glue.** The controls are form-associated, so a `<form>`
  submits, validates and resets them.
- **What you already know.** Events, methods and validation work the way
  `<input>` and `<dialog>` do.
- **Only what you import.** Each element is its own module and a few kilobytes.

The [docs](https://slab-elements.dev) have every component, each with a styled
example to copy, and a [guide to getting started](https://slab-elements.dev/get-started/).

## Usage

### 1. Install the dependencies

```bash
pnpm install slab-elements lit
```

### 2. Import your component

```js
import 'slab-elements/checkbox.js';
```

### 3. Render it

```html
<slab-checkbox label="Label"></slab-checkbox>
```

### 4. Style it

Slab doesn't come with a stylesheet, so a component has no size and nothing to
see until you give it one. Everything you'd want to style is a `part` or a
custom state.

```css
slab-checkbox::part(checkbox) {
  block-size: 1rem;
  border: 1px solid currentcolor;
  inline-size: 1rem;
}

slab-checkbox:state(checked)::part(checkbox) {
  background-color: currentcolor;
}
```

To go further, subclass the component, set `styles`, and register
your subclass under a tag of your own. Import the class from its class module,
`<name>.class.js`, which registers nothing. The component's functional styles
survive yours:

```js
import Checkbox from 'slab-elements/checkbox.class.js';
import { css } from 'lit';

customElements.define(
  'acme-checkbox',
  class extends Checkbox {
    static styles = css`
      /* ... */
    `;
  },
);
```

## Accessibility

Every change is tested in the latest Chromium, Firefox and WebKit. Axe checks
every component for known violations, ARIA snapshot tests pin down each one's
roles, names and states, and keyboard tests cover what each component does with
the keyboard, including in right-to-left layouts. In October 2026 I audited the
semantics, keyboard support and announcements of all 52 components Slab had
then, and fixed everything I found.

In November 2026 I went through the 21 riskiest components by hand with
VoiceOver in Chrome, and the nine riskiest of those in Safari too, and fixed
what I found. I build components, though. I'm not an accessibility specialist.
I haven't checked the other 12 in Safari yet, or tried NVDA, JAWS, TalkBack,
voice control or switch access. Automated tools only catch some problems. And
since Slab is headless, contrast, focus rings and target sizes come down to
your styles.

If a component doesn't work with your assistive technology, please
[open an issue](https://github.com/ynotdraw/slab-elements/issues/new?template=accessibility.yml)
with what you used and what you heard. Pull requests are welcome too.
[Accessibility](https://slab-elements.dev/accessibility/) on the docs site has
more.

## AI disclosure

Slab is built with AI assistance. Much of the code, tests, and docs were
written with Claude Code, with me directing and reviewing it. Every
change goes through the same bar: typecheck, lint, and a Playwright suite held
at 100% coverage, with accessibility checked by Axe and ARIA snapshots.

## Credits

Slab began as a fork of [Glide Core](https://github.com/CrowdStrike/glide-core),
a Web Component design system published by CrowdStrike under the Apache License
2.0. See [NOTICE](NOTICE) for the original copyright and license.
