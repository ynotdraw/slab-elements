---
title: Image Crop
group: Form
element: '<img> + <input type=range>'
tags: [slab-image-crop]
summary: 'An image with an area on it to crop to, moved and resized by pointer or keyboard, and drawn onto a canvas when you want the result.'
example: |
  <div class="stack">
    <slab-styled-image-crop
      id="image-crop-example"
      alt="A tower crane over a half-built block at dusk"
      aspect-ratio="1"
      data-preview="image-crop-preview"
      src="/examples/crane-at-dusk.svg"
    ></slab-styled-image-crop>
    <div>Preview</div>
    <img id="image-crop-preview" alt="The cropped image" width="120" height="120" style="border: 2px solid currentcolor" />
  </div>
usage: |
  <slab-image-crop alt="Profile photo" aspect-ratio="1" src="photo.jpg"></slab-image-crop>
---

There's no native element for cropping, so Image Crop is a native `<img>` with an area over it. `src`, `alt` and `crossorigin` are the image's. When it loads, the area covers most of it, centered, and it dispatches "load". Drag the area to move it, and its edges and corners to resize it. `aspect-ratio` keeps it to a width over a height, such as "1" for a square or "16 / 9", the way CSS's `aspect-ratio` does.

`crop` is the area, as a `DOMRectReadOnly` in the image's own pixels, not the pixels it's shown at, so it's the same however big the image is on the page. Set it to move the area from code, such as `crop = { x: 0, y: 0, width: 400, height: 400 }`. It dispatches "input" as the user moves or resizes the area, and "change" when they let go, as a range input does.

When you want the cropped image, `toCanvas()` draws what's in the area onto a new `<canvas>`, at the image's own resolution. From there it's the platform's: `canvas.toBlob()` for a file to upload, or `canvas.toDataURL()` to show it. An image from another origin taints the canvas unless it's served with CORS and `crossorigin` is set, as with any image drawn on a canvas. Before the image loads, `toCanvas()` throws an "InvalidStateError".

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
import { useRef } from 'react';

export function Avatar({ src }) {
  const imageCrop = useRef(null);

  function onClick() {
    imageCrop.current.toCanvas().toBlob((blob) => {
      fetch('/avatar', { method: 'POST', body: blob });
    }, 'image/webp');
  }

  return (
    <>
      <slab-image-crop
        alt="Your photo"
        aspect-ratio="1"
        ref={imageCrop}
        src={src}
      ></slab-image-crop>
      <button onClick={onClick}>Save</button>
    </>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
#imageCropRef = createRef<ImageCrop>();

#onClick() {
  this.#imageCropRef.value?.toCanvas().toBlob((blob) => {
    fetch('/avatar', { method: 'POST', body: blob });
  }, 'image/webp');
}

render() {
  return html`
    <slab-image-crop
      alt="Your photo"
      aspect-ratio="1"
      src=${this.src}
      ${ref(this.#imageCropRef)}
    ></slab-image-crop>
    <button @click=${this.#onClick}>Save</button>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
import { useTemplateRef } from 'vue';

defineProps(['src']);

const imageCrop = useTemplateRef('image-crop');

function onClick() {
  imageCrop.value.toCanvas().toBlob((blob) => {
    fetch('/avatar', { method: 'POST', body: blob });
  }, 'image/webp');
}
</script>

<template>
  <slab-image-crop
    alt="Your photo"
    aspect-ratio="1"
    ref="image-crop"
    :src="src"
  ></slab-image-crop>
  <button @click="onClick">Save</button>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  let { src } = $props();
  let imageCrop;

  function onclick() {
    imageCrop.toCanvas().toBlob((blob) => {
      fetch('/avatar', { method: 'POST', body: blob });
    }, 'image/webp');
  }
</script>

<slab-image-crop
  alt="Your photo"
  aspect-ratio="1"
  bind:this={imageCrop}
  {src}
></slab-image-crop>
<button {onclick}>Save</button>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import { on } from '@ember/modifier';

function save() {
  document
    .querySelector('slab-image-crop')
    .toCanvas()
    .toBlob((blob) => {
      fetch('/avatar', { method: 'POST', body: blob });
    }, 'image/webp');
}

<template>
  <slab-image-crop
    alt="Your photo"
    aspect-ratio="1"
    src={{@src}}
  ></slab-image-crop>
  <button type="button" {{on "click" save}}>Save</button>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```js
button.addEventListener('click', () => {
  imageCrop.toCanvas().toBlob((blob) => {
    fetch('/avatar', { method: 'POST', body: blob });
  }, 'image/webp');
});
```

</slab-tabs-panel>

</slab-tabs>

## Accessibility

The area and each of its four edges hold a visually hidden range input, which is what's focused and what a screenreader reads, so screenreaders on phones can adjust them with a swipe up or down. The area's is named "Crop area", and its value text reads its size and where it is, "320 by 160 pixels, at 40, 20". Each edge's is named for its edge, such as "Top edge", and its value is where that edge is. `crop-label`, `top-label`, `right-label`, `bottom-label` and `left-label`, or `imageCropArea`, `imageCropPosition` and the rest in `registerStrings()`, word them. The corners are only dragged, since the edges already do what they do. Give the image an `alt` that says what it is, as you would a native `<img>`.

## Styling

Style it through `::part(image)`, `::part(selection)` for the area, and `::part(handle)` for each edge and corner, which also has a part for where it is, such as `::part(top)` or `::part(top-left)`. With no styles, the handles have no size, so give them one to grab. What's outside the area is the image itself, so shade it with a large `box-shadow` on the selection, and `overflow: hidden` on `::part(container)` to keep the shadow on the image. `:state(dragging)` is there for guides while it's dragged, such as thirds.

The image and its area aren't mirrored right-to-left, so left and right are the image's own. The inputs are focused rather than the selection and handles, so a focus ring goes on `::part(focus-visible)`, which the selection or handle whose input has visible focus has.

## Keyboard

| Key                | On the area                        | On an edge                                                                                 |
| ------------------ | ---------------------------------- | ------------------------------------------------------------------------------------------ |
| Arrow keys         | Move it the way they point.        | Move the top or bottom edge up or down, or the left or right edge, as a range input steps. |
| Page Up, Page Down | Move it up or down 10 steps.       | Move the edge 10 steps.                                                                    |
| Home, End          | Move it to the left or right edge. | Move the edge as far as it goes either way.                                                |

A step is a hundredth of the image's width or height. The area is never smaller than 10 of the image's pixels across.
