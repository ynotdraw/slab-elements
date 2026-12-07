---
title: Listbox
group: Selection
element: '[role=listbox]'
tags: [slab-listbox, slab-option, slab-option-group]
summary: 'A list of Options to pick one or more from, right on the page instead of in a popup.'
example: |
  <slab-styled-listbox label="Crew" multiple>
    <slab-styled-option value="ana" selected>Ana, finisher</slab-styled-option>
    <slab-styled-option value="ben">Ben, pump operator</slab-styled-option>
    <slab-styled-option value="chen">Chen, form setter</slab-styled-option>
    <slab-styled-option value="dee">Dee, laborer</slab-styled-option>
    <slab-styled-option value="eli" disabled>Eli, on leave</slab-styled-option>
  </slab-styled-listbox>
usage: |
  <slab-listbox label="Size" name="size">
    <slab-option value="s">Small</slab-option>
    <slab-option value="m" selected>Medium</slab-option>
    <slab-option value="l">Large</slab-option>
  </slab-listbox>
---

Option, documented here, is also what [Select](../select/) and
[Combobox](../combobox/) use.

To group Options under a heading, put them in a `slab-option-group` with a `label`. It's a `[role=group]` named by its label, and its Options are still the Listbox's, so the keys and selection work across groups as across the rest. Select and Combobox take Option Groups too, and Combobox hides one while its filter hides every Option in it.

```html
<slab-listbox label="Produce">
  <slab-option-group label="Fruit">
    <slab-option>Apple</slab-option>
    <slab-option>Banana</slab-option>
  </slab-option-group>

  <slab-option-group label="Vegetables">
    <slab-option>Carrot</slab-option>
  </slab-option-group>
</slab-listbox>
```

## Long lists

For thousands of Options, set `virtual`. Only the Options in or near view are laid out, and spacers take the room of the rest, so the scrollbar is the size it would be with all of them. The Options are still all there, so the keys, typeahead, selection and the form value reach every one, and the list scrolls to whichever becomes active. Each Option that's rendered gets `aria-posinset` and `aria-setsize`, so a screenreader still says "4 of 5,000".

Give `::part(listbox)` a block size so it scrolls. Options are taken to be the same height as each other, which is measured from the ones on screen.

```html
<style>
  slab-listbox::part(listbox) {
    block-size: 20rem;
  }
</style>

<slab-listbox label="City" virtual>
  <slab-option>Aachen</slab-option>
  <slab-option>Aalborg</slab-option>
  <!-- And thousands more -->
</slab-listbox>
```

## Loading more

To load Options as they're scrolled to, listen for "loadmore". Listbox dispatches it as the end of its Options nears the user's view, whether the Listbox scrolls or the page does. Set `busy` while you load, then add the Options and unset it. While it's busy, the listbox is `aria-busy`, what's in the `loading` slot shows after the Options, and "loadmore" isn't dispatched. If the end is still in view once it isn't busy, it's dispatched again. When there's nothing more, add nothing and leave `busy` unset, and it won't be dispatched again until the end is scrolled away from and back to.

The `loading` slot is hidden from the accessibility tree, since a listbox may hold only Options. Style it through `::part(loading)` and the Listbox through `:state(busy)`. It works with `virtual` too.

```html
<slab-listbox label="City">
  <slab-option>Aachen</slab-option>
  <span slot="loading">Loading…</span>
</slab-listbox>

<script type="module">
  const listbox = document.querySelector('slab-listbox');

  listbox.addEventListener('loadmore', async () => {
    listbox.busy = true;

    const cities = await fetchCities({ after: listbox.options.length });

    listbox.append(
      ...cities.map((city) => {
        const option = document.createElement('slab-option');
        option.textContent = city;
        return option;
      }),
    );

    listbox.busy = false;
  });
</script>
```

## Keyboard

| Key          | What it does                                                              |
| ------------ | ------------------------------------------------------------------------- |
| Up, Down     | Moves the active Option, stopping at each end and skipping disabled ones. |
| Home, End    | Moves to the first or last Option.                                        |
| A character  | Moves to the next Option whose label starts with what's typed.            |
| Enter, Space | Selects the active Option, or toggles it when `multiple` is set.          |

With `multiple`, Shift with Up or Down moves and toggles, Shift with Space
selects from the last selected Option to the active one, Control or Command
with Shift and Home or End selects from the active one to the first or last,
and Control or Command with A selects every Option, or none.
