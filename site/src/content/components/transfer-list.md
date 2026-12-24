---
title: Transfer List
group: Selection
element: '[role=group]'
apg:
  name: 'Listboxes with Rearrangeable Options'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/listbox/examples/listbox-rearrangeable/'
tags: [slab-transfer-list]
summary: 'Two Listboxes with buttons between them, for choosing some of a long list by moving them from one side to the other.'
example: |
  <slab-styled-transfer-list label="Crew for Tuesday's pour" name="crew">
    <slab-styled-listbox label="Available" slot="source" multiple>
      <slab-styled-option value="ana">Ana, finisher</slab-styled-option>
      <slab-styled-option value="ben">Ben, pump operator</slab-styled-option>
      <slab-styled-option value="chen">Chen, form setter</slab-styled-option>
      <slab-styled-option value="dee">Dee, laborer</slab-styled-option>
      <slab-styled-option value="eli" disabled>Eli, on leave</slab-styled-option>
    </slab-styled-listbox>
    <slab-styled-listbox label="On the crew" slot="target" multiple>
      <slab-styled-option value="fay">Fay, foreman</slab-styled-option>
    </slab-styled-listbox>
    <span slot="description">Select people, then Add or Remove them. Double-clicking moves one.</span>
  </slab-styled-transfer-list>
usage: |
  <slab-transfer-list label="Toppings" name="toppings">
    <slab-listbox label="Available" slot="source" multiple>
      <slab-option value="basil">Basil</slab-option>
      <slab-option value="olives">Olives</slab-option>
    </slab-listbox>

    <slab-listbox label="Chosen" slot="target" multiple>
      <slab-option value="cheese">Cheese</slab-option>
    </slab-listbox>
  </slab-transfer-list>
---

Put two [Listboxes](../listbox/) in it, one in the `source` slot and one in the `target` slot, and give each a `label` and `multiple`. The Options in `target` are what's chosen. They're the Transfer List's `values`, and they're submitted under its `name`, one entry each, as a `<select multiple>`'s selected options are. The Listboxes don't need a `name` of their own.

Selecting an Option only marks it to be moved. Add moves the selected Options from `source` to `target`, Remove moves them back, and Add all and Remove all move every enabled Option. An Option keeps its place among the others wherever it goes, so one that's moved back lands where it started. A disabled Option stays where it is, and counts toward the value when it's in `target`.

Moving Options dispatches "input" and "change", and screenreaders are told what moved and where, such as "Basil moved to Chosen". The Listboxes' own "input" and "change" are about what's selected in them, so they stop at the Transfer List. A button with nothing to move is `aria-disabled` rather than disabled, so focus stays on it after a move. Style it through the lack of `:state(can-add)`, `:state(can-add-all)`, `:state(can-remove)` or `:state(can-remove-all)`.

Set `values` to choose Options from code. It moves the Options with those values to `target` and every other back to `source`, without dispatching anything.

## Filtering

For a long list, put an [Autocomplete](../autocomplete/) in either slot in place of a Listbox. Add all and Remove all move only the Options its filter leaves shown.

```html
<slab-transfer-list label="Countries" name="countries">
  <slab-autocomplete
    label="Available"
    placeholder="Filter countries"
    slot="source"
    multiple
  >
    <slab-option value="ca">Canada</slab-option>
    <slab-option value="mx">Mexico</slab-option>
    <slab-option value="us">United States</slab-option>
  </slab-autocomplete>

  <slab-listbox label="Chosen" slot="target" multiple></slab-listbox>
</slab-transfer-list>
```

## Buttons

The buttons say "Add", "Add all", "Remove" and "Remove all". Change them with `add-label`, `add-all-label`, `remove-label` and `remove-all-label`, or slot an icon into `add-icon`, `add-all-icon`, `remove-icon` or `remove-all-icon`, and the label stays the button's name. Laying them out, such as stacked between the Listboxes on a wide screen and in a row on a narrow one, is up to your styles, through `::part(group)` and `::part(actions)`.

## Keyboard

| Key          | What it does                                                                      |
| ------------ | --------------------------------------------------------------------------------- |
| Tab          | Moves through the first Listbox, the buttons, then the second Listbox.            |
| Space, Enter | In a Listbox, selects the active Option. On a button, moves what it says it does. |

Everything else in each Listbox works as in a [Listbox](../listbox/#keyboard).
