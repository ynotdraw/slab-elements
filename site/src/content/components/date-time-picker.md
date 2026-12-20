---
title: Date Time Picker
group: Form
element: '<input type=datetime-local>'
apg:
  name: 'Date Picker Dialog'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/'
tags: [slab-date-time-picker]
summary: 'A Date Time Field with a button that opens a Calendar and a time input in a popover, so the picker is the same in every browser and yours to style.'
example: |
  <slab-styled-date-time-picker label="Pour starts" min="2026-11-30T06:00" time-zone="America/Chicago" time-zones="America/New_York America/Chicago America/Denver America/Los_Angeles" value="2026-12-02T07:30">
    <span slot="description">In the job site's time zone. Trucks leave the plant an hour before.</span>
  </slab-styled-date-time-picker>
usage: |
  <slab-date-time-picker label="Starts" name="starts" time-zone-name="starts-time-zone" required></slab-date-time-picker>
---

It's [Date Time Field](../date-time-field/), so the input, the value, the time zone select, validity and the form all work the same. The browser's own picker is hidden where it can be, and the button beside the input opens a [Calendar](../calendar/) and a native time input in a non-modal dialog named by the label. Firefox keeps its own icon in the input, which can't be hidden.

## Picking a day and a time

Picking a day sets the value's date and keeps its time. Changing the time sets the value's time. Each dispatches "input" and "change", as typing does, and the picker stays open, so a day and then a time can be picked in one go. Escape and a click outside close it, and focus goes back to the button when it closes from inside.

Like a native datetime-local input, it has no value until it has a date and a time. With no value, a time picked first waits in the time input until a day is picked, and a day picked first takes midnight, which the time input then changes.

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
export function Starts() {
  function onChange(event) {
    event.target.value; // "2026-12-02T07:30"
  }

  return (
    <slab-date-time-picker
      label="Starts"
      name="starts"
      onchange={onChange}
    ></slab-date-time-picker>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
#onChange(event: Event) {
  const picker =
    event.target as HTMLElementTagNameMap['slab-date-time-picker'];

  picker.value; // "2026-12-02T07:30"
}

render() {
  return html`
    <slab-date-time-picker
      label="Starts"
      name="starts"
      @change=${this.#onChange}
    ></slab-date-time-picker>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
function onChange(event) {
  event.target.value; // "2026-12-02T07:30"
}
</script>

<template>
  <slab-date-time-picker
    label="Starts"
    name="starts"
    @change="onChange"
  ></slab-date-time-picker>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  function onchange(event) {
    event.target.value; // "2026-12-02T07:30"
  }
</script>

<slab-date-time-picker
  label="Starts"
  name="starts"
  {onchange}
></slab-date-time-picker>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
import { on } from '@ember/modifier';

function onChange(event) {
  event.target.value; // "2026-12-02T07:30"
}

<template>
  <slab-date-time-picker
    label="Starts"
    name="starts"
    {{on "change" onChange}}
  ></slab-date-time-picker>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```js
const picker = document.querySelector('slab-date-time-picker');

picker.addEventListener('change', () => {
  picker.value; // "2026-12-02T07:30"
});
```

</slab-tabs-panel>

</slab-tabs>

Opening it focuses the selected day, or else today, kept between the days of `min` and `max`. `open` reflects whether it's open, and `showPicker()` and `hidePicker()` open and close it. Like a native input's, `showPicker()` only works from a user gesture, such as a click, and throws while it's disabled or read-only.

The Calendar gets the days of `min` and `max`, so days outside them can't be picked. A time before `min` on its day, or after `max` on its, can still be picked, and is a `rangeUnderflow` or `rangeOverflow`, as it would be typed into the input. `step` is passed to the time input. `months`, `week-start` and `isDateUnavailable` are passed to the Calendar, as on [Date Picker](../date-picker/).

The button is named "Choose date and time" and the time input "Time", which `button-label` and `time-label`, or `registerStrings()`'s `dateTimePickerButton` and `dateTimePickerTime`, change. The Calendar's parts are exported with the same names, so style its days with `::part(day)`, `::part(selected)` and the rest, and the time input with `::part(time)`.

## Icons in the buttons

The button reads "Choose date and time", or what `button-label` says. Slot an icon into `button-icon` to show it instead of the text, and icons into `previous-icon` and `next-icon` for the Calendar's month buttons. The buttons keep their names, so leave the icons without names of their own:

```html
<slab-date-time-picker label="…">
  <svg slot="button-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
  <svg slot="previous-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
  <svg slot="next-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
</slab-date-time-picker>
```

## Keyboard

| Key                  | What it does                                                    |
| -------------------- | --------------------------------------------------------------- |
| Alt+Down             | In the input, opens the picker.                                 |
| Enter, Space         | On the button, opens or closes the picker. On a day, picks it.  |
| Tab                  | Moves from the Calendar to the time input, and back.            |
| Up, Down             | In the time input, steps the focused part of the time.          |
| Escape               | Closes the picker, and focuses the button.                      |
| Arrows, Page Up/Down | On the Calendar, moves between days and months, as on Calendar. |
| Enter (in the input) | Submits the form.                                               |
