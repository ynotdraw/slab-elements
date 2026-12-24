---
title: Autocomplete
group: Selection
element: '<input role=combobox> + [role=listbox]'
apg:
  name: 'Combobox'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/'
tags: [slab-autocomplete]
summary: 'A search input over a list of Options that stays in view, filtering it as you type. A Listbox with a search, for picking labels in a Popover or filters in a panel.'
example: |
  <slab-styled-autocomplete label="Labels" placeholder="Filter labels" multiple>
    <slab-styled-option value="footing" selected>Footing</slab-styled-option>
    <slab-styled-option value="slab">Slab on grade</slab-styled-option>
    <slab-styled-option value="driveway">Driveway</slab-styled-option>
    <slab-styled-option value="patio">Patio</slab-styled-option>
    <slab-styled-option value="sidewalk">Sidewalk</slab-styled-option>
    <slab-styled-option value="stamped" disabled>Stamped, booked out</slab-styled-option>
    <span slot="empty">No labels match.</span>
  </slab-styled-autocomplete>
usage: |
  <slab-autocomplete label="Country" name="country" placeholder="Search">
    <slab-option value="ca">Canada</slab-option>
    <slab-option value="mx">Mexico</slab-option>
    <slab-option value="us">United States</slab-option>
    <span slot="empty">No results</span>
  </slab-autocomplete>
---

It's [Listbox](../listbox/) with a search input above its Options, and everything a Listbox does it does too: one Option selected, or any number with `multiple`, `value` and `values`, the form value, `required` and validity, Option Groups, `virtual` for thousands of Options, and "loadmore" with `busy`.

What's typed only filters. It never becomes the value, and Options that are filtered out stay selected. Focus stays in the input, which is a combobox whose listbox is always shown, and points at the active Option with `aria-activedescendant`, so the arrow keys and Enter work on the list while typing still works on the input.

Use it where the Options should stay in view as the user narrows them down, such as a labels picker in a [Popover](../popover/) or a list of filters in a side panel. Where a field should show the value and open its Options in a popup, use [Combobox](../combobox/). For a search that runs a command, use [Command Palette](../command-palette/).

```html
<slab-popover label="Labels">
  <button slot="anchor" type="button">Labels</button>

  <slab-autocomplete
    label="Labels"
    placeholder="Filter labels"
    multiple
    hide-label
  >
    <slab-option value="bug">Bug</slab-option>
    <slab-option value="docs">Documentation</slab-option>
    <slab-option value="feature">Feature</slab-option>
    <span slot="empty">No labels match.</span>
  </slab-autocomplete>
</slab-popover>
```

## Filtering

Typing filters the Options by their text, ignoring case, and makes the first one left the active one, so Enter selects the best match. An Option Group with nothing left in it is hidden too. When nothing matches, the listbox is hidden, the Autocomplete matches `:state(empty)`, and what's slotted into `empty` is shown. Once typing pauses, screenreaders are told how many Options are left, such as "3 results", or what's slotted into `empty` when none are. Set `resultsLabel` to a function of the count to change what they're told.

Replace `filter` to match on more, like keywords:

```js
autocomplete.filter = (option, query) => {
  return `${option.text} ${option.dataset.keywords}`
    .toLowerCase()
    .includes(query.toLowerCase());
};
```

To fetch Options from a server as the user types, listen for "search", which is dispatched each time `query` changes, and set `filter` to one that always returns `true`, so the Options you give it are shown as they are. Set `busy` while they load. The listbox stays shown while it's busy, with the `loading` slot at its end, so "No results" doesn't flash in between. Its own "input" and "change" are about its value, as a Listbox's are, not about what's typed.

```js
autocomplete.filter = () => true;

autocomplete.addEventListener('search', async () => {
  autocomplete.busy = true;

  const people = await searchPeople(autocomplete.query);

  autocomplete.replaceChildren(
    ...people.map(({ id, name }) => {
      const option = document.createElement('slab-option');
      option.value = id;
      option.textContent = name;
      return option;
    }),
  );

  autocomplete.busy = false;
});
```

## Keyboard

| Key                                        | What it does                                                                                               |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Up, Down                                   | Move the active Option, stopping at each end and skipping disabled ones.                                   |
| Shift + Up, Down                           | With `multiple`, moves the active Option and toggles it.                                                   |
| Enter                                      | Selects the active Option, or toggles it with `multiple`. Typing makes the first match active.             |
| Escape                                     | Empties the input, when there's something in it. Otherwise it's left alone, so a Popover around it closes. |
| Home, End, Space, …                        | Stay the input's, as in any input.                                                                         |
| Control or Command with Shift and Down, Up | Moves the active Option past the next or previous one, when `reorderable`.                                 |
