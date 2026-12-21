---
title: Calendar
group: Data
element: '<table role=grid>'
apg:
  name: 'Date Picker Dialog'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/'
tags: [slab-calendar]
summary: "A month of days to pick from, or with `range`, a range of them. It's the grid from the APG's date picker, keyboard and all."
example: |
  <div class="stack">
    <slab-styled-calendar min="2026-10-12" max="2026-12-18" value="2026-10-16"></slab-styled-calendar>
    <slab-styled-calendar months="2" range value="2026-10-19/2026-10-23"></slab-styled-calendar>
  </div>
usage: |
  <slab-calendar value="2026-03-14"></slab-calendar>
---

Picking a day tells screenreaders which day is now selected, since a focused day's selection changing isn't read out on its own. Change what they're told with `selectedLabel`, a function of the formatted day.

With `range`, the first day picked starts a range and the second ends it, in either order. Until the second is picked, the days between the first and the one focused or hovered are `::part(preview)`. Then `value` is the range as "yyyy-mm-dd/yyyy-mm-dd", the ISO 8601 form of an interval, and "change" is dispatched. Its days are `::part(selected)`, and its ends `::part(range-start)` and `::part(range-end)`. Screenreaders are told when the first day starts the range, and what the range is once the second ends it. Change what they're told with `rangeStartedLabel` and `rangeSelectedLabel`, functions of the formatted day and range.

## Unavailable dates

To keep days from being picked, such as weekends or ones already booked, set `isDateUnavailable` to a function of a "yyyy-mm-dd" day that returns `true` for each one. It's a property, so it's set from script. Unlike days outside `min` and `max`, an unavailable day can still be focused, so the keys move across it as across any other, but it can't be selected. It's `aria-disabled` and `::part(unavailable)`. With `range`, a range can't span one: once the first day is picked, the days past the nearest unavailable day on either side are `::part(disabled)` until the last is picked. The function is called as the days are drawn, so set a new one when what it returns changes.

<slab-tabs class="frameworks-tabs" label="Framework">
<slab-tabs-tab panel="React">React</slab-tabs-tab>
<slab-tabs-tab panel="Lit">Lit</slab-tabs-tab>
<slab-tabs-tab panel="Vue">Vue</slab-tabs-tab>
<slab-tabs-tab panel="Svelte">Svelte</slab-tabs-tab>
<slab-tabs-tab panel="Ember">Ember</slab-tabs-tab>
<slab-tabs-tab panel="HTML">HTML</slab-tabs-tab>

<slab-tabs-panel name="React">

```jsx
const booked = new Set(['2026-10-21', '2026-10-22']);

function isUnavailable(date) {
  const day = new Date(date).getUTCDay();
  return day === 0 || day === 6 || booked.has(date);
}

export function Booking() {
  return (
    <slab-calendar isDateUnavailable={isUnavailable} range></slab-calendar>
  );
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Lit">

```ts
const booked = new Set(['2026-10-21', '2026-10-22']);

function isUnavailable(date: string) {
  const day = new Date(date).getUTCDay();
  return day === 0 || day === 6 || booked.has(date);
}

// In your element:
render() {
  return html`
    <slab-calendar range .isDateUnavailable=${isUnavailable}></slab-calendar>
  `;
}
```

</slab-tabs-panel>

<slab-tabs-panel name="Vue">

```vue
<script setup>
const booked = new Set(['2026-10-21', '2026-10-22']);

function isUnavailable(date) {
  const day = new Date(date).getUTCDay();
  return day === 0 || day === 6 || booked.has(date);
}
</script>

<template>
  <slab-calendar :isDateUnavailable="isUnavailable" range></slab-calendar>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="Svelte">

```svelte
<script>
  const booked = new Set(['2026-10-21', '2026-10-22']);

  function isUnavailable(date) {
    const day = new Date(date).getUTCDay();
    return day === 0 || day === 6 || booked.has(date);
  }
</script>

<slab-calendar isDateUnavailable={isUnavailable} range></slab-calendar>
```

</slab-tabs-panel>

<slab-tabs-panel name="Ember">

```gjs
const booked = new Set(['2026-10-21', '2026-10-22']);

function isUnavailable(date) {
  const day = new Date(date).getUTCDay();
  return day === 0 || day === 6 || booked.has(date);
}

<template>
  <slab-calendar isDateUnavailable={{isUnavailable}} range></slab-calendar>
</template>
```

</slab-tabs-panel>

<slab-tabs-panel name="HTML">

```html
<slab-calendar range></slab-calendar>

<script type="module">
  const booked = new Set(['2026-10-21', '2026-10-22']);

  document.querySelector('slab-calendar').isDateUnavailable = (date) => {
    const day = new Date(date).getUTCDay();
    return day === 0 || day === 6 || booked.has(date);
  };
</script>
```

</slab-tabs-panel>

</slab-tabs>

## More than one month

Set `months` to show that many months side by side, from the one the tabbable day is in. Each month has its own grid, named by its own `::part(month-heading)`, and the heading between the buttons names them all, such as "October – November 2026". The keys move from one month to the next as they do in one, and the months shown follow the tabbable day. The previous and next buttons move them a month at a time. Lay the months out with `::part(months)`, which holds a `::part(month)` for each.

```html
<style>
  slab-calendar::part(months) {
    display: flex;
    flex-wrap: wrap;
    gap: 1.5rem;
  }
</style>

<slab-calendar months="2" range></slab-calendar>
```

## Week start and calendar systems

A Calendar is in the language of the nearest `lang` attribute, or the browser's. Its month and weekday names, each day's full date and its numbers come from `Intl` in that language, and so does the day its weeks start on: Sunday in "en-US", Monday in "en-GB" and "de", and Saturday in "fa". Set `week-start` to start them on another day, from 0 for Sunday to 6 for Saturday. A browser that can't tell the language's first day of the week starts on Sunday.

Its months and years are the language's calendar system's too. That's the Gregorian calendar in most languages, and the Persian in "fa". Set `calendar` to show another, such as "hebrew", "islamic-umalqura", "persian", "ethiopic" or "japanese", by the name `Intl` gives it, or add it to the language, as in `lang="en-u-ca-hebrew"`. The grid then shows that calendar's months, with as many days as each has, and the keys and buttons move a month or a year of it. A calendar the browser doesn't know is the Gregorian.

`value`, `min`, `max` and the days `isDateUnavailable` is given stay Gregorian "yyyy-mm-dd" dates whatever the calendar, as a native date input's do, so they mean the same day to a server.

```html
<slab-calendar calendar="hebrew" value="2026-10-16"></slab-calendar>

<div lang="fa">
  <slab-calendar value="2026-10-16"></slab-calendar>
</div>
```

Date Picker, Date Range Picker and Date Time Picker pass `calendar` and `week-start` to their Calendar, and their language with them.

## Icons in the month buttons

The month buttons read "Previous month" and "Next month", or what `previous-label` and `next-label` say. Slot icons into `previous-icon` and `next-icon` to show them instead of the text. The buttons are still named by their labels, so leave the icons without names of their own. Date Picker, Date Range Picker and Date Time Picker take the same two slots and pass them to their Calendar:

```html
<slab-calendar>
  <svg slot="previous-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
  <svg slot="next-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
</slab-calendar>
```

## Keyboard

| Key                | What it does                                             |
| ------------------ | -------------------------------------------------------- |
| Left, Right        | Moves a day, into the month before or after at an end.   |
| Up, Down           | Moves a week.                                            |
| Home, End          | Moves to the start or end of the week.                   |
| Page Up, Page Down | Moves back or forward a month. With Shift, a year.       |
| Enter, Space       | Selects the day and dispatches "change".                 |
| Escape             | With `range`, starts over after the first day is picked. |
