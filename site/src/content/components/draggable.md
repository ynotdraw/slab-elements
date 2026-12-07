---
title: Draggable
group: Data
element: 'handle <button> + [role=group]'
tags: [slab-draggable, slab-drop-zone]
summary: 'Something the user drags onto a drop zone, by its handle or with the keyboard, with the same drag events native drag and drop has.'
example: |
  <div style="display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr))">
    <slab-styled-drop-zone label="To do" data-move style="min-block-size: 12rem">
      <slab-styled-draggable label="Footings">Footings</slab-styled-draggable>
      <slab-styled-draggable label="Garage slab">Garage slab</slab-styled-draggable>
    </slab-styled-drop-zone>
    <slab-styled-drop-zone label="Pouring" data-move style="min-block-size: 12rem">
      <slab-styled-draggable label="Foundation walls">Foundation walls</slab-styled-draggable>
    </slab-styled-drop-zone>
    <slab-styled-drop-zone label="Cured" data-move style="min-block-size: 12rem"></slab-styled-drop-zone>
  </div>
usage: |
  <slab-drop-zone label="To do" accept="application/x-task">
    <slab-draggable label="Footings">
      <svg slot="handle" aria-hidden="true">…</svg>
      Footings
    </slab-draggable>
  </slab-drop-zone>
  <slab-drop-zone label="Done" accept="application/x-task"></slab-drop-zone>
---

Drag a Draggable by its handle, a `<button>` named "Drag" and its `label`, and it follows the pointer until it's dropped. Or press Space or Enter on the handle to pick it up, move it between the Drop Zones that take it with the arrow keys, and press Space or Enter again to drop it. Escape, or moving focus away, cancels. What's in the handle is yours, such as a grip icon in its `handle` slot.

It dispatches the drag events native drag and drop does, as `DragEvent`s with a `DataTransfer`, whether it's dragged by a mouse, a finger or the keyboard: "dragstart" on the Draggable, "dragenter", "dragover", "dragleave" and "drop" on the Drop Zones, then "dragend" on the Draggable. So a single "drop" listener covers every way of dragging. Pointer drags follow the pointer by the Draggable's `translate`. Set `translate: none` on it to keep it in place.

Neither element moves anything. Only your page knows what a drop means, so do it in the Drop Zone's "drop", as a page with native drag and drop does:

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
export function Tasks() {
  function onDragStart(event) {
    event.dataTransfer.setData('application/x-task', 'footings');
  }

  function onDrop(event) {
    const task = event.dataTransfer.getData('application/x-task');
    // Move the task to Done.
  }

  return (
    <>
      <slab-drop-zone label="To do" accept="application/x-task">
        <slab-draggable label="Footings" ondragstart={onDragStart}>
          Footings
        </slab-draggable>
      </slab-drop-zone>
      <slab-drop-zone
        label="Done"
        accept="application/x-task"
        ondrop={onDrop}
      ></slab-drop-zone>
    </>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
#onDragStart(event: DragEvent) {
  event.dataTransfer?.setData('application/x-task', 'footings');
}

#onDrop(event: DragEvent) {
  const task = event.dataTransfer?.getData('application/x-task');
  // Move the task to Done.
}

render() {
  return html`
    <slab-drop-zone label="To do" accept="application/x-task">
      <slab-draggable label="Footings" @dragstart=${this.#onDragStart}>
        Footings
      </slab-draggable>
    </slab-drop-zone>
    <slab-drop-zone
      label="Done"
      accept="application/x-task"
      @drop=${this.#onDrop}
    ></slab-drop-zone>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
function onDragStart(event) {
  event.dataTransfer.setData('application/x-task', 'footings');
}

function onDrop(event) {
  const task = event.dataTransfer.getData('application/x-task');
  // Move the task to Done.
}
</script>

<template>
  <slab-drop-zone label="To do" accept="application/x-task">
    <slab-draggable label="Footings" @dragstart="onDragStart">
      Footings
    </slab-draggable>
  </slab-drop-zone>
  <slab-drop-zone
    label="Done"
    accept="application/x-task"
    @drop="onDrop"
  ></slab-drop-zone>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  function ondragstart(event) {
    event.dataTransfer.setData('application/x-task', 'footings');
  }

  function ondrop(event) {
    const task = event.dataTransfer.getData('application/x-task');
    // Move the task to Done.
  }
</script>

<slab-drop-zone label="To do" accept="application/x-task">
  <slab-draggable label="Footings" {ondragstart}>Footings</slab-draggable>
</slab-drop-zone>
<slab-drop-zone
  label="Done"
  accept="application/x-task"
  {ondrop}
></slab-drop-zone>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import { on } from '@ember/modifier';

function onDragStart(event) {
  event.dataTransfer.setData('application/x-task', 'footings');
}

function onDrop(event) {
  const task = event.dataTransfer.getData('application/x-task');
  // Move the task to Done.
}

<template>
  <slab-drop-zone label="To do" accept="application/x-task">
    <slab-draggable label="Footings" {{on "dragstart" onDragStart}}>
      Footings
    </slab-draggable>
  </slab-drop-zone>
  <slab-drop-zone
    label="Done"
    accept="application/x-task"
    {{on "drop" onDrop}}
  ></slab-drop-zone>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```js
draggable.addEventListener('dragstart', (event) => {
  event.dataTransfer.setData('application/x-task', 'footings');
});

done.addEventListener('drop', (event) => {
  const task = event.dataTransfer.getData('application/x-task');
  // Move the task to Done.
});
```

</slab-tabs-panel>

</slab-tabs>

A Draggable carries its `label` as "text/plain" to start, and whatever you set in "dragstart" too. Cancel "dragstart" to stop the drag. A Drop Zone takes a drop only of what matches its `accept`, a comma-separated list of data types such as "application/x-task" or "text/\*", and of anything when it's unset. It takes nothing while it's `disabled`. `drop-effect`, "move" by default, is set as the drag's `dropEffect`, so "dragend" can tell whether the Draggable was moved, copied or not dropped at all ("none"), and a drag's `effectAllowed` keeps it off Drop Zones whose effect it doesn't allow.

Drop Zones also take native drags from outside Slab, such as a link or some text from another window, by the same `accept`, so the same "drop" listener handles those too. For files, use [File Drop](/components/file-drop/).

Screenreaders hear each step with the keyboard, such as "Footings picked up", "Footings over Pouring, 2 of 3" and "Footings dropped on Pouring", and the handle is described with how to drag it. Word them yourself with `instructions-label` and the `grabbedLabel`, `overLabel`, `droppedLabel`, `canceledLabel` and `noDropZonesLabel` functions.

A Draggable has `:state(grabbed)` while it's picked up or dragged. A Drop Zone has `:state(droppable)` while a Draggable it would take is dragged, so the places it can go stand out, and `:state(over)` while that drag is over it. To put items in order within a list, use [Sortable List](/components/sortable-list/).

## Keyboard

| Key                     | What it does                                                     |
| ----------------------- | ---------------------------------------------------------------- |
| Tab                     | Moves to each handle, then to what's in the Draggable.           |
| Space, Enter            | On a handle, picks it up. While it's picked up, drops it.        |
| Right Arrow, Down Arrow | Moves a picked up Draggable to the next Drop Zone that takes it. |
| Left Arrow, Up Arrow    | Moves it to the previous Drop Zone that takes it.                |
| Home, End               | Moves it to the first or the last Drop Zone that takes it.       |
| Escape                  | Cancels a drag, by the keyboard or a pointer.                    |
