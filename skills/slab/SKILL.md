---
name: slab
description: Build UI with Slab (the slab-elements package), headless Web Components with keyboard, focus, ARIA and form support on native elements. Use when a project depends on slab-elements, when code uses `<slab-*>` tags or imports from `slab-elements/*.js`, or when asked for accessible, unstyled components that work in any framework.
---

# Slab

Slab is a headless Web Component library, published as `slab-elements`. Each element handles keyboard and focus, ARIA, form participation and events on top of the native element it maps to. It ships no visual styles. You style it from outside with `::part()` and `:state()`, or subclass it.

The most common mistake is to guess a React-style API: `onChange` props, `isOpen`, `selectedKey`, controlled values, render props. Slab has none of that. **It works like a native element.** If you know what `<input>`, `<dialog>` and `[popover]` do, assume Slab does the same, then check the component's reference.

## Before you write code

1. Pick the component from the index at the bottom of this file. Each row's "Built on" says which native element or ARIA role it is.
2. Read its reference in `references/<component>.md`. It has the import, the usage, the keyboard, the behavior and the full API: attributes, properties, methods, events, slots, CSS parts and CSS states. It's generated from the package's own manifest, so trust it over memory. Never invent an attribute, event, part or state that isn't listed there.
3. Write markup first, then wire behavior with properties, methods and events the way you would a native element.

## Install and import

```sh
pnpm add slab-elements lit
```

`lit` is a peer dependency. Each element is its own module, and importing it registers its tag. Import exactly the modules you use. An element made of parts has a module per part, and each part must be imported too:

```js
import 'slab-elements/tabs.js';
import 'slab-elements/tabs.tab.js';
import 'slab-elements/tabs.panel.js';

import 'slab-elements/select.js';
import 'slab-elements/option.js'; // <slab-option>, shared by Select, Combobox, Listbox, Autocomplete and Command Palette
```

Every element's module has a class module beside it, `slab-elements/<module>.class.js`, which exports the same class and registers nothing. Use it to register your own tag names, in a scoped registry, or where two versions of Slab could share a page. It registers none of the element's parts either, so register those too. Default to the registering modules.

The package exports only `slab-elements/<module>.js`, `slab-elements/<module>.class.js`, `slab-elements/custom-elements.json` and `slab-elements/package.json`. There's no barrel or default import of everything, and `slab-elements/library/*` is private.

## Native conventions

These hold for every element. Follow them rather than habits from React component libraries.

- **Attributes in, events out.** Configure with attributes in markup and properties in script. Listen with `addEventListener` for the native event names: `input`, `change`, `toggle`, `beforetoggle`, `cancel`, `close`, `invalid`, plus a few of Slab's own, like Copy Button's `copy-error`. Each component's reference lists them.
- **Events from code are quiet.** Like native controls, `input` and `change` fire only for user changes. Setting `value` or `checked` from code dispatches nothing.
- **Attribute is the default, property is the current state.** As on `<input>`, the `checked` and `value` attributes are where a control starts, and the properties are where it is now. Toggling a Checkbox doesn't change its `checked` attribute, so read `element.checked` and style `:state(checked)`, never `[checked]`.
- **Every control needs a name.** Give it `label`. An element that needs one and has none throws during development on localhost, and goes unnamed anywhere else. To hide the label visually and keep it for screen readers, add `hide-label`. Don't put `aria-label` or `aria-labelledby` on the host instead, since they don't reach the control inside in every browser.
- **Open and close the native way.** Anything with `open` reflects it, dispatches a `ToggleEvent` named `toggle` (with `oldState` and `newState`, and not bubbling, like a popover's) and matches `:state(open)`. Popups such as Popover, Menu, Select, Combobox, Tooltip and Hover Card have `show()` and `hide()`, as a popover does, and dispatch a cancelable `beforetoggle` first. They, Context Menu and Navigation Menu Item also have `toggle(force?)`, like `togglePopover()`, and Select and Combobox have `showPicker()`, which needs a user gesture. Check the reference before calling a method. What expands rather than opens, a Tree Item, a Navigation Tree Item or a nested Table Row, has `expanded` instead, and its `toggle` bubbles.
- **Dialogs are `<dialog>`.** `showModal()` opens Dialog, Alert Dialog, Drawer and Command Palette as a modal. `show()` or setting `open` opens a non-modal one, as on `<dialog>`. Add Slab's `modal` attribute when `open` is bound declaratively (as a framework does) and you want a modal. `close(returnValue)`, `requestClose()`, `<form method="dialog">` and the `cancel` and `close` events work as natively.
- **Choices are `multiple` and `values`.** Listbox, Autocomplete, Select, Combobox, Tree, Tree Select and Toggle Group take `multiple`. `values` is the array, and `value` is the first of them. Tree says which are selected with `selectedItems`. Checkbox Group and Tags Input have `value` and `values` too, but no `multiple`: they always take more than one.
- **Numbers match the native element.** Meter and Progress take numbers. Slider and Number take strings, like `<input type=range>`, and add `valueAsNumber`. Number's `format-options` takes `Intl.NumberFormat` options as JSON, for a currency, percent or unit. Its value is still a plain number string, and a percent's is a fraction, so 0.12 shows as 12%.
- **Drag and drop has the native events.** Draggable dispatches `dragstart` and `dragend`, and Drop Zones get `dragenter`, `dragover`, `dragleave` and `drop`, as `DragEvent`s with a `DataTransfer`, whether the drag is by mouse, touch or keyboard. Set data with `event.dataTransfer.setData()` in `dragstart`, and read it in `drop`. Slab never moves anything on a drop: your `drop` listener does. To reorder a list, or move items between lists that share a `group`, use Sortable List instead.
- **Collections reorder with `reorderable`.** Tree, Grid List, Listbox, Table and Data Grid take `reorderable`: the user drags an item, or holds Control or Command and Shift and presses Up or Down, and Slab moves the element in the DOM itself. The moved item dispatches "move", which bubbles, so update your data from where it is now and key each item in a framework. Table and Data Grid add a handle column for it. Moving isn't selecting, so no "change".
- **Loading more is yours, on `loadmore`.** Listbox, Autocomplete, Combobox, Table and Data Grid dispatch `loadmore` as the end of their items nears the user's view. Set `busy` while you fetch and append, then unset it. While busy they're `aria-busy`, show the `loading` slot at the end and don't ask again. When there's nothing more, append nothing and leave `busy` unset. To search as the user types, listen for Combobox's or Autocomplete's `search`, read its `query`, and set `filter` to `() => true` so it shows what you load. Feed has `busy` too, with loading left to you.
- **Menu loads on open the same way.** Menu dispatches `loadmore` while it's open with the end of its items in view, so an empty one asks as it opens. It asks again each time it opens, and once `busy` is unset if you added items and the end is still in view, so return early once you've loaded everything. Its `loadmore` doesn't bubble, so listen on the submenu itself for a submenu's.
- **Menu Items can be links.** Set `href`, and `target`, `rel` or `download`, on a Menu Item. Don't put an `<a>` in one. Cancel its `click` to route on the client.
- **`readonly` only where native has it**: fields that take typing, Combobox, Tags Input and Rating. Checkbox, Select and Slider don't have it.
- **Toggle buttons aren't form controls.** For a set of choices in a form, use Checkbox Group or Radio Group, not Toggle Group.

## Forms

Slab's controls are form-associated, so they behave like `<input>` in a plain `<form>`: they submit `name` and `value`, reset with the form and restore with the page. There's no form library to wire up and no hidden inputs to add.

```html
<form>
  <slab-text-field
    label="Email"
    name="email"
    type="email"
    required
  ></slab-text-field>
  <slab-checkbox
    label="Send me updates"
    name="updates"
    value="yes"
  ></slab-checkbox>
  <button>Sign up</button>
</form>
```

- Validation is native: `required`, `pattern`, `min`, `max`, `minlength` and the rest mean what they mean on `<input>`. Use `checkValidity()`, `reportValidity()`, `setCustomValidity()`, `validity` and `validationMessage` as you would natively. `setCustomValidity('')` clears only the custom error.
- For an error you already know about, such as one from a server, set the `custom-validity` attribute: it's `setCustomValidity()` from markup, and its message shows right away. For wording of your own, slot it into `validity-message`, which shows in place of the message's text.
- An invalid control fires `invalid`. Cancel it to keep the validity message hidden. Style the error with `:state(error)`, which matches once validity has been reported, and the `validity-message` part.
- Put hints in the `description` slot: `<span slot="description">8 characters or more</span>`. It becomes the accessible description.
- `new FormData(form)` and `value` are current inside `input` and `change` listeners.
- `<slab-form>` is optional, for when the form itself should be a Slab element. To give a native control Slab's label, description and validity wiring, wrap it in `<slab-field>`.

## Styling

Nothing ships styled, so an element has no size and nothing to see until you style it. Reach its insides only through the parts and states its reference lists:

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

- Use `::part(name)` and `:state(name)`. Classes and selectors can't reach into the shadow root, so utility classes style only the host and what you slot in.
- Prefer `:state(open)`, `:state(disabled)` and the rest over attribute selectors, since state can change without the attribute.
- Hold space or hide slotted content until the element is defined with `:not(:defined)`.
- A closed popup's part is `display: none`, as its native element is. To animate it in and out, put the transitions on the part, the open style under `:state(open)`, and where it opens from in `@starting-style`. Transition `display` and `overlay` with `allow-discrete`, so it stays shown and on top while it closes. [Animate opening and closing](https://slab-elements.dev/animation/) has the recipe for each element.
- Popups sit beside their anchor through CSS anchor positioning and flip when there's no room. Pick the side with `placement`, line them up with the anchor's start, center or end with `align`, and move them farther away with `offset`, in pixels, on top of any margin on the part. Popover, Menu, Select, Tooltip and Hover Card default to `align="center"`; Combobox and the date pickers to `align="start"`. Don't hand-write `position-area` unless those can't express it.
- To make a design-system component, subclass the element, set `static styles`, and register it under your own tag. Import the class from its class module, so the `slab-` tag isn't registered too. Slab's functional styles, like a visually hidden label, survive yours:

```js
import Checkbox from 'slab-elements/checkbox.class.js';
import { css } from 'lit';

customElements.define(
  'acme-checkbox',
  class extends Checkbox {
    static styles = css`
      [part~='checkbox'] {
        block-size: 1rem;
      }
    `;
  },
);
```

Each component's docs page (linked from its reference) has a styled example, `<slab-styled-*>`, to copy. Those styled tags aren't in the package. Don't import or use them. To start a design from all of them at once, the [starter kit](https://slab-elements.dev/starter-kit/) is a download of every styled example, as Lit subclasses to copy into the project and as plain CSS for the headless tags, themed with `--slab-styled-*` custom properties on `:root`.

## Frameworks

There's no wrapper package. The tag is the component in React, Vue, Svelte, Ember, Angular, server templates and plain HTML.

- **React 19** sets properties and listens for events with `on` plus the exact event name, lowercase: `onchange`, `ontoggle`, `oncopy-error`. Not `onChange`. Before React 19, use a ref and `addEventListener`.
- **Vue** needs `compilerOptions.isCustomElement: (tag) => tag.startsWith('slab-')` in its Vue plugin config. Listen with `@change`, `@toggle` and so on.
- **Svelte 5** listens with `onchange`. Don't wrap an element with `slot="…"` children in a Svelte component, since Svelte would take the slot.
- **Ember** sets attributes from the template, and properties for dynamic values such as `max={{10}}` when the element has a property by that name. Listen with `{{on "change" this.handler}}`. Wrapping an element in a component with `...attributes` and `{{yield}}` keeps `slot="…"` children.
- **Server rendering** (Next.js, Nuxt, SvelteKit, Astro, Ember): importing an element on the server is safe, and by default its tag is sent empty. The element upgrades in the browser once its module loads, so the import must reach the client. To send its shadow root too, render with `@lit-labs/ssr`, through `@lit-labs/ssr-react` as the JSX import source in Next.js or `@semantic-ui/astro-lit` in Astro. In the browser, import `slab-elements/server-rendering.js` before any element, so what someone typed before the JavaScript loaded is kept. In Astro, do that in a module that re-exports the elements, since each one is loaded on its own. Slab doesn't need Lit's hydration module. Until the JavaScript loads `:state()` doesn't match, so put `selected` on the first Tab and `hidden` on the other Tab Panels in the markup. React doesn't attach `on…` handlers to a custom element it hydrates, so add listeners in an effect there. [Server rendering](https://slab-elements.dev/server-rendering/) has the setup. In React Server Components, import it from a `'use client'` module.
- **TypeScript**: each module adds its tag to `HTMLElementTagNameMap`. For typed templates, add one of these once: `import type {} from 'slab-elements/react.js';`, `'slab-elements/vue.js'`, `'slab-elements/svelte.js'` or `'slab-elements/ember.js'` (Glint, by attribute name, in a `.d.ts` file, since Babel can't parse an empty type import in `.gjs`). Other frameworks can use `SlabElementProps` and `SlabElementEvents` from `slab-elements/jsx.js`.

## Words and languages

Where an element makes its own text, mostly names for screen readers, it's English until translated. Register strings once per language, and elements use them by their nearest `lang`:

```js
import { registerStrings } from 'slab-elements/strings.js';

registerStrings('de', {
  alertDismiss: 'Schließen',
  paginationPage: (page) => `Seite ${page}`,
});
```

The `Strings` type lists every key. An attribute on the element, like Alert's `dismiss-label`, wins over registered strings.

A button that shows Slab's own text, such as Alert's dismiss button or Carousel's previous and next, takes an icon in its place in a slot named like its label, such as `dismiss-icon` for `dismiss-label`. The button stays named by the label, so give the icon `aria-hidden="true"` and no name of its own.

## Accessibility

Slab does the ARIA, focus and keyboard for you, following the ARIA Authoring Practices Guide. Don't add `role`, `tabindex` or `aria-*` to Slab elements to "fix" them, and don't reimplement keyboard handling. Your part is:

- A `label` on every control, Tabs, Menu and other named widget, even when it's hidden with `hide-label`.
- Real, focusable content in slots: a `<button slot="anchor">` for Popover, Menu and Tooltip, not a `<div>`.
- Headings you choose. Dialog's `label` isn't a heading, so slot your own, such as `<h2 slot="label">`, at the right level.
- Visible focus styles through the parts, since nothing ships styled.
- Tooltips for short, supplementary text only. Use Hover Card or Popover for anything interactive.
- Keyboard shortcuts through Keyboard Shortcut, `<slab-keyboard-shortcut keys="Mod+S">` inside the button it presses or with `for`, rather than your own `keydown` listener. It sets `aria-keyshortcuts` on the control, shows the keys the platform's way, and stays out of fields and modals.

For a change with nothing on the page to say it, like an autosave or a result count, use `announce()` rather than adding a live region of your own. It calls `ariaNotify()` where the browser has it, falls back to live regions, and reads from inside an open modal dialog:

```js
import { announce } from 'slab-elements/announce.js';

announce('Saved');
announce('Could not save', { priority: 'high' }); // Interrupts. For errors.
```

## Testing

Test Slab in a real browser: Playwright, Cypress, WebdriverIO or Vitest's browser mode. jsdom and happy-dom lack popovers, form association and custom states, so Slab elements can't render there. Query them as you would native ones. Playwright's `getByRole` and `getByLabel` reach through shadow roots, so `page.getByRole('switch', { name: 'Notifications' })` finds a Switch. Then assert on properties like `checked` and `value`, and on events.

For Playwright, the package ships testers that drive the elements that take several steps, the way a user would: `SelectTester`, `ComboboxTester`, `ListboxTester`, `MenuTester`, `ContextMenuTester`, `CalendarTester`, `DatePickerTester`, `DateRangePickerTester`, `DateTimePickerTester` and `TreeTester`, from `slab-elements/testing/playwright.js`. Make one with a locator for the element, and pass `{ interaction: 'keyboard' }` to use only keys. Prefer them to clicking an element's internals yourself.

```ts
import { MenuTester, SelectTester } from 'slab-elements/testing/playwright.js';

await new SelectTester(page.locator('slab-select')).selectOption('Banana');
await new MenuTester(page.locator('slab-menu')).clickItem('Share', 'Email');
```

## Browsers

Chrome and Edge 125, Firefox 126 and Safari 17.4 or newer. Don't add polyfills for popovers or custom states. Timer formats with `Intl.DurationFormat`, which needs Chrome 129 and Firefox 136. Before those it shows plain digits, such as "01:05", so don't polyfill that either.

## Components

<!-- components:start -->

<!-- Generated by src/build/skill.ts. Edit the components' pages in site/src/content/components, not this. -->

### Overlays

- [Alert](references/alert.md): `slab-alert`, built on `[role=alert]`. An inline message that gets announced when it shows up. Put it on the page empty, then fill it in when there's something to say.
- [Alert Dialog](references/alert-dialog.md): `slab-alert-dialog`, built on `<dialog role=alertdialog>`. A modal dialog that asks before something can't be undone. Focus starts on Cancel, and a click outside doesn't close it.
- [Command Palette](references/command-palette.md): `slab-command-palette`, built on `<dialog> + <input role=combobox>`. A search for commands, opened as a modal with `showModal()`: type to filter a list of Options, then Enter runs the best match. It's a Combobox in a Dialog.
- [Dialog](references/dialog.md): `slab-dialog`, built on `<dialog>`. A dialog built on the native `<dialog>`, modal or not. A modal one keeps focus inside, closes on Escape, and makes the rest of the page inert, just as a native one does.
- [Drawer](references/drawer.md): `slab-drawer`, built on `<dialog>`. A dialog for a side panel. Non-modal by default, so the page behind it stays usable, or modal through `showModal()`.
- [Floating Panel](references/floating-panel.md): `slab-floating-panel`, built on `<dialog>`. A non-modal dialog that floats over the page like a window, moved by its title bar and resized from its corner, with a pointer or the arrow keys.
- [Hover Card](references/hover-card.md): `slab-hover-card`, built on `[popover]`. A preview of what a link leads to, shown beside it on hover and keyboard focus, with room for links and buttons of its own.
- [Lightbox](references/lightbox.md): `slab-lightbox`, built on `<dialog>`. A full-screen image viewer that opens over the page, one image at a time, with swipe, zoom and pan by pointer, pinch, wheel or keyboard.
- [Popover](references/popover.md): `slab-popover`, built on `[popover]`. Content that pops up beside the element that opened it, in the top layer, and gets dismissed the way a native popover does.
- [Toast](references/toast.md): `slab-toast`, built on `[role=status]`. A polite heads-up that something just happened. It lives on the page up front, so screen readers actually hear it.
- [Tooltip](references/tooltip.md): `slab-tooltip`, built on `[role=tooltip]`. A short description that shows up beside an element on hover and focus.
- [Tour](references/tour.md): `slab-tour`, `slab-tour-step`, built on `[role=dialog][popover]`. A guided walk through a page, one step at a time, each in a non-modal dialog beside the element it points at, with Back, Next and a way out.

### Disclosure

- [Accordion](references/accordion.md): `slab-accordion`, built on `group of <details>`. A group of Disclosures where opening one can close the others. Great for FAQs.
- [Carousel](references/carousel.md): `slab-carousel`, built on `CSS scroll snap + <button>s`. Slides one after another that swipe and snap with CSS, with Previous, Next and a marker per slide.
- [Disclosure](references/disclosure.md): `slab-disclosure`, built on `<details>`. Show and hide content behind a summary. It's a native `<details>` with a few extras.
- [Image Compare](references/image-compare.md): `slab-image-compare`, built on `<input type=range>`. Two images laid over each other, with a divider that's dragged, or moved with the keyboard, to compare before and after.
- [Marquee](references/marquee.md): `slab-marquee`, built on `[role=marquee] + <button>`. A row of logos or headlines that moves across in a loop, pauses for the pointer and focus, and has a button to stop it.
- [Scroll Area](references/scroll-area.md): `slab-scroll-area`, built on `native overflow scrolling + [role=region]`. A scrolling region with scrollbars you style, over the native scrolling the wheel, touch, the keyboard and screenreaders already know.
- [Splitter](references/splitter.md): `slab-splitter`, built on `<input type=range>`. Two panes with a separator between them that resizes them, dragged or moved with the keyboard.

### Navigation

- [Breadcrumb](references/breadcrumb.md): `slab-breadcrumb`, built on `<nav> + <ol>`. The trail of links to the current page, as an ordered list in a navigation landmark. Separators are yours to add.
- [Button Group](references/button-group.md): `slab-button-group`, built on `[role=group]`. Buttons that belong together, named as a group. Make a split button from one with a Menu.
- [Context Menu](references/context-menu.md): `slab-context-menu`, `slab-menu-item`, built on `[role=menu] + [popover]`. Menu's Menu Items, opened where the user right-clicks or long-presses, or from the keyboard, in place of the browser's own menu.
- [Keyboard Shortcut](references/keyboard-shortcut.md): `slab-keyboard-shortcut`, built on `<kbd> + aria-keyshortcuts`. Keys that press a button, open a summary or focus a field from anywhere on the page, shown the way each platform writes them.
- [Menu](references/menu.md): `slab-menu`, `slab-menu-item`, `slab-menu-group`, built on `[role=menu] + [popover]`. A button that opens a list of actions. It's the APG's menu button, keyboard and all.
- [Menubar](references/menubar.md): `slab-menubar`, built on `[role=menubar]`. A row of Menus, such as File, Edit and View, with the arrow keys to move between them. It's the APG's menubar.
- [Navigation Menu](references/navigation-menu.md): `slab-navigation-menu`, `slab-navigation-menu-item`, built on `<nav> + <button aria-expanded>`. A site's navigation: links, plus buttons that show and hide links of their own. It's the APG's disclosure navigation, not a menu.
- [Navigation Tree](references/navigation-tree.md): `slab-navigation-tree`, `slab-navigation-tree-item`, built on `<nav> + <a> + <button aria-expanded>`. A sidebar's navigation: nested links that expand and collapse, with the current page marked. It's the APG's disclosure navigation, not a tree.
- [Pagination](references/pagination.md): `slab-pagination`, built on `<nav> + <button>s`. Buttons for moving between pages, with an ellipsis for the ones it doesn't show.
- [Steps](references/steps.md): `slab-steps`, `slab-steps-step`, built on `<ol> + aria-current="step"`. Where the user is in a task of several steps, such as a checkout or a setup wizard, as a numbered list. Steps can be buttons that go back.
- [Table of Contents](references/table-of-contents.md): `slab-table-of-contents`, built on `<nav> + <ol>`. An "On this page" list of links to the sections of a page, nested by their headings, that marks the one being read as the page scrolls.
- [Tabs](references/tabs.md): `slab-tabs`, `slab-tabs-tab`, `slab-tabs-panel`, built on `[role=tablist]`. Tabs and their Panels, with one Panel showing at a time.
- [Toolbar](references/toolbar.md): `slab-toolbar`, built on `[role=toolbar]`. A group of controls that Tab reaches once, with the arrow keys to move between them.
- [Tree](references/tree.md): `slab-tree`, `slab-tree-item`, built on `[role=tree]`. A nested list of items that expand and collapse, to pick one or more from.

### Selection

- [Autocomplete](references/autocomplete.md): `slab-autocomplete`, built on `<input role=combobox> + [role=listbox]`. A search input over a list of Options that stays in view, filtering it as you type. A Listbox with a search, for picking labels in a Popover or filters in a panel.
- [Combobox](references/combobox.md): `slab-combobox`, built on `<input role=combobox>`. A text input that filters a list of Options as you type, to pick one or, with `multiple`, several as removable tags.
- [Listbox](references/listbox.md): `slab-listbox`, `slab-option`, `slab-option-group`, built on `[role=listbox]`. A list of Options to pick one or more from, right on the page instead of in a popup.
- [Select](references/select.md): `slab-select`, built on `[role=combobox] + [role=listbox]`. A button that opens a list of Options to pick one or more from. It submits like a `<select>` does.
- [Toggle Button](references/toggle-button.md): `slab-toggle-button`, built on `<button aria-pressed>`. One button that stays pressed until it's pressed again, for a setting that's on or off.
- [Toggle Group](references/toggle-group.md): `slab-toggle-group`, `slab-toggle-group-button`, built on `[role=group]`. A row of toggle buttons that Tab reaches once, with one pressed at a time or several.
- [Transfer List](references/transfer-list.md): `slab-transfer-list`, built on `[role=group]`. Two Listboxes with buttons between them, for choosing some of a long list by moving them from one side to the other.
- [Tree Select](references/tree-select.md): `slab-tree-select`, `slab-tree-item`, built on `[role=combobox] + [role=tree]`. A button that opens a Tree to pick one or more of its Tree Items from, for choices that nest. It submits like a `<select>` does.

### Form

- [Angle Slider](references/angle-slider.md): `slab-angle-slider`, built on `<input type=range>`. A dial to pick an angle from, such as a rotation or the direction of a gradient.
- [Checkbox](references/checkbox.md): `slab-checkbox`, built on `<input type=checkbox>`. A checkbox built on the native one, with an indeterminate state and form validation.
- [Checkbox Group](references/checkbox-group.md): `slab-checkbox-group`, built on `[role=group]`. A set of Checkboxes with one label, one value, and one validity between them.
- [Color Area](references/color-area.md): `slab-color-area`, built on `<input type=range>`. A two-dimensional area for a color's saturation and brightness, one of the parts of a color picker of your own.
- [Color Picker](references/color-picker.md): `slab-color-picker`, built on `<input type=range>`. A color picker with a saturation and brightness area, hue and alpha sliders, a hex field and swatches.
- [Color Slider](references/color-slider.md): `slab-color-slider`, built on `<input type=range>`. A slider for one channel of a color, its hue, saturation, brightness or alpha, one of the parts of a color picker of your own.
- [Color Swatch Picker](references/color-swatch-picker.md): `slab-color-swatch-picker`, built on `[role=listbox]`. Swatches to pick a color from, on their own or as one of the parts of a color picker of your own.
- [Color Wheel](references/color-wheel.md): `slab-color-wheel`, built on `<input type=range>`. A ring of hues to pick a color's hue from, one of the parts of a color picker of your own.
- [Copy Button](references/copy-button.md): `slab-copy-button`, built on `<button>`. Copy text to the clipboard with a button, and say so once it has.
- [Date Field](references/date-field.md): `slab-date-field`, built on `<input type=date>`. A date field built on the native date input. The browser brings its own picker.
- [Date Picker](references/date-picker.md): `slab-date-picker`, built on `<input type=date>`. A Date Field with a button that opens a Calendar in a popover, so the picker is the same in every browser and yours to style.
- [Date Range Field](references/date-range-field.md): `slab-date-range-field`, built on `<input type=date>`. A start and an end date, each on the native date input, linked so the end is never before the start.
- [Date Range Picker](references/date-range-picker.md): `slab-date-range-picker`, built on `<input type=date>`. A Date Range Field with a button that opens a range Calendar in a popover, so both days are picked in one calendar that looks the same in every browser.
- [Date Time Field](references/date-time-field.md): `slab-date-time-field`, built on `<input type=datetime-local>`. A date and time field built on the native datetime-local input, with a time zone select beside it.
- [Date Time Picker](references/date-time-picker.md): `slab-date-time-picker`, built on `<input type=datetime-local>`. A Date Time Field with a button that opens a Calendar and a time input in a popover, so the picker is the same in every browser and yours to style.
- [Editable](references/editable.md): `slab-editable`, built on `<button> + <input>`. Text that is edited in place, such as a title or a name: a button showing the value that becomes an input when pressed.
- [Field](references/field.md): `slab-field`, built on `<label>`. A label wired up to a control of your own. Bring any input, select, or element you like.
- [File Drop](references/file-drop.md): `slab-file-drop`, built on `<input type=file>`. A file input you can also drop files onto. One list of files, either way.
- [Form](references/form.md): `slab-form`, built on `<form>`. A `<form>` that Slab's controls submit, reset and validate with, like native ones.
- [Image Crop](references/image-crop.md): `slab-image-crop`, built on `<img> + <input type=range>`. An image with an area on it to crop to, moved and resized by pointer or keyboard, and drawn onto a canvas when you want the result.
- [Month Field](references/month-field.md): `slab-month-field`, built on `<select> + <input type=number>`. A month of a year, with the value and validity of a native month input, which desktop Firefox and Safari show as a plain text box.
- [Number](references/number.md): `slab-number`, built on `<input type=number>`. A number field built on the native one, with stepping and validation included.
- [Password Field](references/password-field.md): `slab-password-field`, built on `<input type=password>`. A password input with a button that shows and hides what was typed.
- [Pin Input](references/pin-input.md): `slab-pin-input`, built on `<input>`. A PIN or one-time code field: a row of native inputs, one per character, that submits as one value.
- [Radio Group](references/radio-group.md): `slab-radio-group`, `slab-radio-group-radio`, built on `[role=radiogroup]`. A set of Radios with one label, one value, and exactly one checked.
- [Range Slider](references/range-slider.md): `slab-range-slider`, built on `<input type=range>`. A two-thumb slider for picking a range, with a thumb at each end that can meet but not pass the other.
- [Rating](references/rating.md): `slab-rating`, built on `[role=radiogroup] + <input type=radio>s`. A row of native radios from 1 to `max`, with one label and one value, that previews the value under the pointer.
- [Search Field](references/search-field.md): `slab-search-field`, built on `<input type=search>`. A search input with a button that clears it, and Escape that does the same.
- [Signature Pad](references/signature-pad.md): `slab-signature-pad`, built on `[role=application] + <canvas>`. A pad to sign with a mouse, a pen or a finger. Its form gets the signature as a PNG, and you get the strokes back to draw it again.
- [Slider](references/slider.md): `slab-slider`, built on `<input type=range>`. A single-thumb slider built on the native range input.
- [Switch](references/switch.md): `slab-switch`, built on `<input type=checkbox role=switch>`. An on and off toggle built on a native checkbox with the switch role.
- [Tags Input](references/tags-input.md): `slab-tags-input`, built on `<input> + <button>s`. A text input that turns what you type into removable tags, for values with no list to pick from, submitted one entry per tag.
- [Text Field](references/text-field.md): `slab-text-field`, built on `<input>`. A single-line text field built on the native input, validation and all.
- [Textarea](references/textarea.md): `slab-textarea`, built on `<textarea>`. A multi-line text field built on the native textarea.
- [Time Field](references/time-field.md): `slab-time-field`, built on `<input type=time>`. A time field built on the native time input. The browser shows a 12- or 24-hour clock for the locale.
- [Token Field](references/token-field.md): `slab-token-field`, built on `<textarea>`. A textarea whose text holds tokens, such as @mentions and /commands, picked from a list that opens as you type a trigger.
- [Week Field](references/week-field.md): `slab-week-field`, built on `<input type=number> + <select>`. A week of a year, with the value and validity of a native week input, which desktop Firefox and Safari show as a plain text box.
- [Wizard](references/wizard.md): `slab-wizard`, `slab-wizard-panel`, built on `<form> + [role=group]`. A form split into steps, one panel at a time, with Back and Next. Next checks the fields in the current step before moving on, and the last step submits the form.

### Data

- [Calendar](references/calendar.md): `slab-calendar`, built on `<table role=grid>`. A month of days to pick from, or with `range`, a range of them. It's the grid from the APG's date picker, keyboard and all.
- [Data Grid](references/data-grid.md): `slab-data-grid`, `slab-table-head`, `slab-table-body`, `slab-table-foot`, `slab-table-row`, `slab-table-column-header`, `slab-table-cell`, built on `[role=grid] + rowgroups, rows and grid cells`. A Table you move through cell by cell with the arrow keys, whose cells can hold buttons, check boxes and text fields. Columns sort and rows can be selected, as in Table.
- [Draggable](references/draggable.md): `slab-draggable`, `slab-drop-zone`, built on `handle <button> + [role=group]`. Something the user drags onto a drop zone, by its handle or with the keyboard, with the same drag events native drag and drop has.
- [Feed](references/feed.md): `slab-feed`, built on `[role=feed] + <article>s`. A list of articles that grows as the user scrolls, like a timeline. Page Down and Page Up move between articles, and a screenreader hears where each one is.
- [Format Bytes](references/format-bytes.md): `slab-format-bytes`, built on `<data>`. A file size or data rate, like "1.5 MB" or "320 kb", in the unit that reads best, in the reader's language.
- [Format Date](references/format-date.md): `slab-format-date`, built on `<time>`. A date or time, written the way the reader's language writes it, in a machine-readable <time>.
- [Format Number](references/format-number.md): `slab-format-number`, built on `<data>`. A number, written the way the reader's language writes it, as currency, a percent, a unit or compact, in a machine-readable <data>.
- [Grid List](references/grid-list.md): `slab-grid-list`, `slab-grid-list-item`, built on `[role=grid] + rows`. A list of rows that can hold their own buttons, links and checkboxes, moved through with the arrow keys and optionally selected.
- [Highlight](references/highlight.md): `slab-highlight`, built on `<mark>`. Text with each match of a query marked, the way a browser's find bar marks it, such as what's typed into a search in each of its results.
- [Media Controls](references/media-controls.md): `slab-media-controls`, built on `<button> + <input type=range>`. Play, seek, volume, captions and full screen controls you can style, around your own video or audio element.
- [Message Log](references/message-log.md): `slab-message-log`, built on `[role=log]`. A chat or assistant conversation that stays scrolled to the newest message and announces each one as it arrives, with a button back to the newest once the user scrolls up.
- [Meter](references/meter.md): `slab-meter`, built on `<meter>`. A measurement in a known range, like disk usage. It tells you which region the value's in, so your design can show it.
- [Progress](references/progress.md): `slab-progress`, built on `<progress>`. How far along a task is, or just that it's happening when you don't know yet. That's your spinner, too.
- [QR Code](references/qr-code.md): `slab-qr-code`, built on `<svg role=img>`. A QR code for a phone to scan, such as a link to open, drawn as an SVG and named for what it holds.
- [Relative Time](references/relative-time.md): `slab-relative-time`, built on `<time>`. How long ago or from now a date is, like "3 minutes ago" or "in 2 days", kept current as time passes.
- [Sortable List](references/sortable-list.md): `slab-sortable-list`, `slab-sortable-list-item`, built on `[role=list] + handle <button>s`. A list the user puts in order, by dragging each item by its handle or with the keyboard, while a screenreader hears where the item is as it moves.
- [Table](references/table.md): `slab-table`, `slab-table-head`, `slab-table-body`, `slab-table-foot`, `slab-table-row`, `slab-table-column-header`, `slab-table-cell`, built on `[role=table] + rowgroups, rows and cells`. Rows and columns, laid out and announced like a native table, that components can render into. Column headers can be buttons that sort, and rows can be selected.
- [Timer](references/timer.md): `slab-timer`, built on `<time role=timer>`. A stopwatch, or a countdown from a duration, that you play and pause the way you would a video.

<!-- components:end -->
