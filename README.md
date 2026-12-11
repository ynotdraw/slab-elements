<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/logos/slab-lockup-paper.svg">
  <img src=".github/logos/slab-lockup-ink.svg" alt="Slab" width="300">
</picture>

Headless Web Components · [slab-elements.dev](https://slab-elements.dev)

[![Build status](https://img.shields.io/github/check-runs/ynotdraw/slab-elements/main)](https://github.com/ynotdraw/slab-elements/actions?query=branch%3Amain)
[![NPM version](https://img.shields.io/npm/v/slab-elements)](https://www.npmjs.com/package/slab-elements)
[![NPM downloads](https://img.shields.io/npm/dm/slab-elements)](https://www.npmjs.com/package/slab-elements)
[![License](https://img.shields.io/github/license/ynotdraw/slab-elements)](LICENSE)

</div>

Slab ships behavior and nothing about how it looks: keyboard and focus
handling, ARIA, form participation, and events. Every component is built on the
native element it corresponds to, so it inherits that element's semantics
rather than reimplementing them. Only where the platform has no element for the
job does it use an ARIA role instead. The design is yours, through `::part()` and
`:state()`.

[![Four apps built from the same Slab elements: a neon cyberpunk console, a finance dashboard, a pottery class booking form and a pixel-art RPG battle](.github/readme/showcase.png)](https://slab-elements.dev/showcase/)

The four apps above use the same elements, each styled by one stylesheet of
`::part()` and `:state()` selectors. [Try them](https://slab-elements.dev/showcase/).

- **80 components**, from Checkbox and Dialog to Combobox, Calendar, Tree and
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

Slab brings no stylesheet, so a component has no size and nothing to see until
you give it one. Everything a design needs to reach is a `part` or a custom
state:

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

To go further than that, subclass the component, set `styles`, and register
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
the keyboard, including in right-to-left layouts. In October 2026, the semantics, keyboard
support and announcements of all 52 components Slab had then were audited, and
everything found was fixed.

In November 2026, the 21 components most likely to go wrong were also walked
through by hand with VoiceOver on macOS in Chrome, and the nine riskiest of
them in Safari too. The gaps it found have been fixed. That was done to the
best of our ability, not by accessibility specialists. The other 12 haven't
been checked in Safari yet, and NVDA, JAWS, TalkBack, voice control and switch
access haven't been tried. Automated tools catch only some problems.
And since Slab is headless, contrast, focus rings and target sizes are up to
your styles.

If a component doesn't work with your assistive technology, please
[open an issue](https://github.com/ynotdraw/slab-elements/issues/new?template=accessibility.yml)
with what you used and what you heard. Pull requests are welcome too.
[Accessibility](https://slab-elements.dev/accessibility/) on the docs site has
more.

## AI disclosure

Slab is built with AI assistance. Much of the code, tests, and docs were
written with Claude Code, under the maintainer's direction and review. Every
change goes through the same bar: typecheck, lint, and a Playwright suite held
at 100% coverage, with accessibility checked by Axe and ARIA snapshots.

## Credits

Slab began as a fork of [Glide Core](https://github.com/CrowdStrike/glide-core),
a Web Component design system published by CrowdStrike under the Apache License
2.0. See [NOTICE](NOTICE) for the original copyright and license.
