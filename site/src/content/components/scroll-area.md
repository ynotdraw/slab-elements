---
title: Scroll Area
group: Disclosure
element: 'native overflow scrolling + [role=region]'
tags: [slab-scroll-area]
summary: 'A scrolling region with scrollbars you style, over the native scrolling the wheel, touch, the keyboard and screenreaders already know.'
example: |
  <slab-styled-scroll-area label="Pour log" style="block-size: 14rem">
    <h3 style="margin-block-start: 0">Pour log</h3>
    <p><strong>6:00</strong> Forms braced on the north wall.</p>
    <p><strong>6:40</strong> First truck on site, 4,000 psi with a 4-inch slump.</p>
    <p><strong>7:05</strong> Pour started from the northeast corner.</p>
    <p><strong>8:30</strong> Third truck in. Vibrating each lift as it goes in.</p>
    <p><strong>9:15</strong> Screeded and bull floated.</p>
    <p><strong>11:00</strong> Bleed water gone. Edging and jointing.</p>
    <p><strong>12:30</strong> Broom finish, then curing compound.</p>
    <p><strong>13:00</strong> Kept wet for seven days before it takes a load.</p>
  </slab-styled-scroll-area>
usage: |
  <slab-scroll-area label="Activity" style="max-block-size: 20rem">
    …
  </slab-scroll-area>
---

What's slotted scrolls inside a viewport that scrolls natively, so the wheel, touch, the keyboard, find in page, `scrollIntoView()`, scroll snapping and screenreaders all work as they do on any scrolling element. Only the browser's own scrollbars are hidden. In their place, a scrollbar for each direction that overflows is laid over the viewport's edge, as overlay scrollbars are, with a thumb that's dragged to scroll and a track that's pressed to jump. The wheel over a scrollbar scrolls the viewport, not the page.

Give it a size, such as a `block-size` or a `max-block-size`, or it grows to fit what's in it and never scrolls. Style the scrollbars through `::part(scrollbar)` and `::part(thumb)`, with `vertical` and `horizontal` to tell them apart, such as `::part(thumb vertical)`. A thumb moves in its scrollbar's padding box, so inset it with a border on the scrollbar, not padding. A thumb's `min-block-size` or `min-inline-size` keeps it big enough to grab over a long list. `::part(corner)` is where the two meet, while both show.

To show the scrollbars only while they're wanted, as on a phone, fade them in on `:hover`, `:focus-within` and `:state(scrolling)`, which it matches while it scrolls and for a moment after. `:state(overflow-y)` and `:state(overflow-x)` say which way it overflows, and `:state(overflow-y-start)`, `:state(overflow-y-end)` and their `x` versions say there's more to scroll to that way, such as for a shadow or a fade at that edge.

The viewport is a region named by `label`. While it overflows, it's in the tab sequence, so it can be focused and scrolled with the keyboard. The scrollbars are hidden from screenreaders, which scroll the viewport as they move through what's in it, as they do past a native scrollbar.

`scrollTop`, `scrollLeft`, `scrollWidth`, `scrollHeight`, `scrollTo()` and `scrollBy()` are the viewport's, and it dispatches the viewport's "scroll", and "scrollend" where the browser has it. Like the native events, neither bubbles. So scroll it from code as you would a native scrolling element, such as back to the top:

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
export function Activity() {
  const scrollArea = useRef(null);

  function onClick() {
    scrollArea.current.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <>
      <slab-scroll-area label="Activity" ref={scrollArea}>
        …
      </slab-scroll-area>
      <button onClick={onClick}>Back to top</button>
    </>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
#scrollAreaRef = createRef<ScrollArea>();

#onClick() {
  this.#scrollAreaRef.value?.scrollTo({ top: 0, behavior: 'smooth' });
}

render() {
  return html`
    <slab-scroll-area label="Activity" ${ref(this.#scrollAreaRef)}>
      …
    </slab-scroll-area>
    <button @click=${this.#onClick}>Back to top</button>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
import { useTemplateRef } from 'vue';

const scrollArea = useTemplateRef('scroll-area');

function onClick() {
  scrollArea.value.scrollTo({ top: 0, behavior: 'smooth' });
}
</script>

<template>
  <slab-scroll-area label="Activity" ref="scroll-area">…</slab-scroll-area>
  <button @click="onClick">Back to top</button>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  let scrollArea;

  function onclick() {
    scrollArea.scrollTo({ top: 0, behavior: 'smooth' });
  }
</script>

<slab-scroll-area label="Activity" bind:this={scrollArea}>…</slab-scroll-area>
<button {onclick}>Back to top</button>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import { on } from '@ember/modifier';

function backToTop() {
  document
    .querySelector('slab-scroll-area')
    .scrollTo({ top: 0, behavior: 'smooth' });
}

<template>
  <slab-scroll-area label="Activity">…</slab-scroll-area>
  <button type="button" {{on "click" backToTop}}>Back to top</button>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```js
button.addEventListener('click', () => {
  scrollArea.scrollTo({ top: 0, behavior: 'smooth' });
});
```

</slab-tabs-panel>

</slab-tabs>

## Keyboard

| Key                       | What it does                                                    |
| ------------------------- | --------------------------------------------------------------- |
| Tab                       | Moves to the viewport while it overflows, then to what's in it. |
| Arrow keys                | Scroll the focused viewport, as natively.                       |
| Page Up, Page Down, Space | Scroll it by about a viewport, as natively.                     |
| Home, End                 | Scroll it to the start or the end, as natively.                 |
