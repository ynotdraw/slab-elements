---
title: Tour
group: Overlays
element: '[role=dialog][popover]'
tags: [slab-tour, slab-tour-step]
summary: 'A guided walk through a page, one step at a time, each in a non-modal dialog beside the element it points at, with Back, Next and a way out.'
example: |
  <p class="actions">
    <button class="styled-button" id="tour-pour" type="button">Pour log</button>
    <button class="styled-button" id="tour-crew" type="button">Crew</button>
    <button class="styled-button" id="tour-weather" type="button">Weather</button>
  </p>

  <button class="styled-button styled-button--danger" type="button" data-show="tour-example">
    Take the tour
  </button>

  <slab-styled-tour id="tour-example" label="Site tour">
    <slab-styled-tour-step label="Welcome to the job site">
      Three things you'll use every day. It takes a minute.
    </slab-styled-tour-step>
    <slab-styled-tour-step anchor="tour-pour" label="Pour log">
      Yards poured, the mix and the slump test, for every truck.
    </slab-styled-tour-step>
    <slab-styled-tour-step anchor="tour-crew" label="Crew">
      Who's on site today, and who's bringing the pump.
    </slab-styled-tour-step>
    <slab-styled-tour-step anchor="tour-weather" label="Weather" placement="right">
      Rain and frost warnings, so nobody pours into either.
    </slab-styled-tour-step>
  </slab-styled-tour>
usage: |
  <slab-tour label="Product tour">
    <slab-tour-step label="Welcome">A quick look around.</slab-tour-step>
    <slab-tour-step anchor="search" label="Search">Find anything from here.</slab-tour-step>
    <slab-tour-step anchor="new" label="New project" placement="right">Start one here.</slab-tour-step>
  </slab-tour>
---

Each Tour Step is shown in turn in a non-modal dialog, a popover in the top layer, beside the element its `anchor` names by `id`. A step without one, such as a welcome, opens in the middle of the viewport. The dialog shows how far through the tour it is, such as "2 of 4", with Back and Next buttons and a button to close the tour. On the last step, Next reads "Done".

Nothing on the page is blocked while it's open. A tour is a guide rather than a modal, so the user can still use what a step points at, and clicking elsewhere doesn't close it. Open it with `show()` or `open`, close it with `hide()`, and listen for "toggle", as on a [Popover](../popover/).

```js
document.querySelector('slab-tour').show();
```

## Steps and anchors

`placement`, `align` and `offset` on a step put the dialog beside its anchor the way they put a Popover beside its own, and it flips when there isn't room. The anchor is scrolled into view when its step shows. Set a step's `anchorElement` instead of `anchor` for an element an `id` can't reach, such as one in a shadow root.

A step's `label` is its title, shown at the top of the dialog in `::part(title)`, and it names the dialog. A step without one has no title, and the dialog is named by the Tour's `label`.

`index` is the current step's, from 0. Back and Next move it and dispatch "change". Setting it moves the tour without one, for a tour that starts partway through.

## Finishing

Done closes the tour, sets its `returnValue` to "done", and takes it back to the first step for the next time it opens. Closed any other way, with its close button or Escape, `returnValue` is "" and the tour stays on its step, so it can pick up where it left off. Check `returnValue` on "toggle" to remember that someone finished it:

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
import { useEffect, useRef } from 'react';

export function Tour() {
  const tour = useRef(null);

  useEffect(() => {
    if (!localStorage.getItem('toured')) {
      tour.current.show();
    }
  }, []);

  function onToggle(event) {
    if (event.newState === 'closed' && event.target.returnValue === 'done') {
      localStorage.setItem('toured', 'true');
    }
  }

  return (
    <slab-tour label="Product tour" ontoggle={onToggle} ref={tour}>
      <slab-tour-step label="Welcome">A quick look around.</slab-tour-step>
      <slab-tour-step anchor="search" label="Search">
        Find anything from here.
      </slab-tour-step>
    </slab-tour>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
@query('slab-tour')
private tour?: HTMLElementTagNameMap['slab-tour'];

firstUpdated() {
  if (!localStorage.getItem('toured')) {
    this.tour?.show();
  }
}

#onToggle(event: ToggleEvent) {
  if (event.newState === 'closed' && this.tour?.returnValue === 'done') {
    localStorage.setItem('toured', 'true');
  }
}

render() {
  return html`
    <slab-tour label="Product tour" @toggle=${this.#onToggle}>
      <slab-tour-step label="Welcome">A quick look around.</slab-tour-step>
      <slab-tour-step anchor="search" label="Search">
        Find anything from here.
      </slab-tour-step>
    </slab-tour>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
import { onMounted, useTemplateRef } from 'vue';

const tour = useTemplateRef('tour');

onMounted(() => {
  if (!localStorage.getItem('toured')) {
    tour.value.show();
  }
});

function onToggle(event) {
  if (event.newState === 'closed' && tour.value.returnValue === 'done') {
    localStorage.setItem('toured', 'true');
  }
}
</script>

<template>
  <slab-tour label="Product tour" ref="tour" @toggle="onToggle">
    <slab-tour-step label="Welcome">A quick look around.</slab-tour-step>
    <slab-tour-step anchor="search" label="Search">
      Find anything from here.
    </slab-tour-step>
  </slab-tour>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  import { onMount } from 'svelte';

  let tour;

  onMount(() => {
    if (!localStorage.getItem('toured')) {
      tour.show();
    }
  });

  function ontoggle(event) {
    if (event.newState === 'closed' && tour.returnValue === 'done') {
      localStorage.setItem('toured', 'true');
    }
  }
</script>

<slab-tour bind:this={tour} label="Product tour" {ontoggle}>
  <slab-tour-step label="Welcome">A quick look around.</slab-tour-step>
  <slab-tour-step anchor="search" label="Search">
    Find anything from here.
  </slab-tour-step>
</slab-tour>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import { on } from '@ember/modifier';
import { modifier } from 'ember-modifier';

const showOnFirstVisit = modifier((tour) => {
  if (!localStorage.getItem('toured')) {
    tour.show();
  }
});

function onToggle(event) {
  if (event.newState === 'closed' && event.target.returnValue === 'done') {
    localStorage.setItem('toured', 'true');
  }
}

<template>
  <slab-tour label="Product tour" {{showOnFirstVisit}} {{on "toggle" onToggle}}>
    <slab-tour-step label="Welcome">A quick look around.</slab-tour-step>
    <slab-tour-step anchor="search" label="Search">
      Find anything from here.
    </slab-tour-step>
  </slab-tour>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-tour label="Product tour">
  <slab-tour-step label="Welcome">A quick look around.</slab-tour-step>
  <slab-tour-step anchor="search" label="Search">
    Find anything from here.
  </slab-tour-step>
</slab-tour>

<script type="module">
  const tour = document.querySelector('slab-tour');

  if (!localStorage.getItem('toured')) {
    tour.show();
  }

  tour.addEventListener('toggle', (event) => {
    if (event.newState === 'closed' && tour.returnValue === 'done') {
      localStorage.setItem('toured', 'true');
    }
  });
</script>
```

</slab-tabs-panel>
</slab-tabs>

## Highlighting the anchor

Behind the dialog, `::part(highlight)` is laid over the current step's anchor, at the same size, in the top layer. It's invisible and lets clicks through to the anchor, and it's only shown while the step has one. Outline the anchor with it, or dim the rest of the page with a large shadow:

```css
slab-tour::part(highlight) {
  border-radius: 4px;
  box-shadow: 0 0 0 100vmax rgb(0 0 0 / 40%);
}
```

The dialog's own margin is its gap from the anchor, so set it only while it's beside one, with `:state(anchored)`. A step without an anchor is centered by the browser's own popover styles.

```css
slab-tour:state(anchored)::part(popover) {
  margin: 0.75rem;
}
```

## Icons in the buttons

The buttons read "Back", "Next", "Done" on the last step, and "Close tour", or what `back-label`, `next-label`, `done-label` and `close-label` say. Slot icons into `back-icon`, `next-icon`, `done-icon` and `close-icon` to show them instead of the text. Each button is still named by its label, so leave the icons without names of their own:

```html
<slab-tour label="Product tour" close-label="Skip tour">
  <svg slot="back-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
  <svg slot="next-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
  <svg slot="close-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
  …
</slab-tour>
```

## Keyboard

| Key          | What it does                                                       |
| ------------ | ------------------------------------------------------------------ |
| Tab          | Moves through the step's content, Back, Next and the close button. |
| Enter, Space | On Back or Next, moves to the previous or next step.               |
| Escape       | While focus is in the tour, closes it.                             |

Focus moves to the dialog when the tour opens and each time it moves to another step, so a screenreader reads the step's name and content. When the tour closes with focus in it, focus goes back to where it was before the tour opened.

## Accessibility

The dialog is a `role="dialog"` named by the current step's title, and it isn't modal, so the rest of the page stays reachable. Back is `aria-disabled` on the first step, rather than `disabled`, so focus stays on it. Give the buttons' text in another language with `back-label`, `next-label`, `done-label` and `close-label`, and the progress with `progressLabel`, or register a translation with `registerStrings()`.

Anchor positioning and a popover's `source` put the dialog beside its anchor. Where either isn't supported, the dialog opens in the middle of the viewport instead, and the tour still works.
