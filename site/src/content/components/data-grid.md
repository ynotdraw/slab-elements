---
title: Data Grid
group: Data
element: '[role=grid] + rowgroups, rows and grid cells'
apg:
  name: 'Grid'
  url: 'https://www.w3.org/WAI/ARIA/apg/patterns/grid/'
tags:
  [
    slab-data-grid,
    slab-table-head,
    slab-table-body,
    slab-table-foot,
    slab-table-row,
    slab-table-column-header,
    slab-table-cell,
  ]
summary: 'A Table you move through cell by cell with the arrow keys, whose cells can hold buttons, check boxes and text fields. Columns sort and rows can be selected, as in Table.'
example: |
  <slab-styled-data-grid aria-label="Pours" multiple reorderable>
    <slab-styled-table-head>
      <slab-styled-table-row>
        <slab-styled-table-column-header>Slab</slab-styled-table-column-header>
        <slab-styled-table-column-header>Yards</slab-styled-table-column-header>
        <slab-styled-table-column-header>Inspected</slab-styled-table-column-header>
        <slab-styled-table-column-header resizable>Notes</slab-styled-table-column-header>
      </slab-styled-table-row>
    </slab-styled-table-head>
    <slab-styled-table-body>
      <slab-styled-table-row>
        <slab-styled-table-cell row-header>Driveway</slab-styled-table-cell>
        <slab-styled-table-cell>12</slab-styled-table-cell>
        <slab-styled-table-cell><slab-styled-checkbox label="Driveway inspected" hide-label checked></slab-styled-checkbox></slab-styled-table-cell>
        <slab-styled-table-cell><slab-styled-text-field label="Driveway notes" hide-label value="Broom finish"></slab-styled-text-field></slab-styled-table-cell>
      </slab-styled-table-row>
      <slab-styled-table-row>
        <slab-styled-table-cell row-header>Garage</slab-styled-table-cell>
        <slab-styled-table-cell>18</slab-styled-table-cell>
        <slab-styled-table-cell><slab-styled-checkbox label="Garage inspected" hide-label></slab-styled-checkbox></slab-styled-table-cell>
        <slab-styled-table-cell><slab-styled-text-field label="Garage notes" hide-label></slab-styled-text-field></slab-styled-table-cell>
      </slab-styled-table-row>
      <slab-styled-table-row>
        <slab-styled-table-cell row-header>Patio</slab-styled-table-cell>
        <slab-styled-table-cell>8</slab-styled-table-cell>
        <slab-styled-table-cell><slab-styled-checkbox label="Patio inspected" hide-label></slab-styled-checkbox></slab-styled-table-cell>
        <slab-styled-table-cell><slab-styled-text-field label="Patio notes" hide-label></slab-styled-text-field></slab-styled-table-cell>
      </slab-styled-table-row>
    </slab-styled-table-body>
  </slab-styled-data-grid>
usage: |
  <h2 id="caption">Pours</h2>

  <slab-data-grid aria-labelledby="caption">
    <slab-table-head>
      <slab-table-row>
        <slab-table-column-header sortable sort="ascending">Slab</slab-table-column-header>
        <slab-table-column-header>Inspected</slab-table-column-header>
      </slab-table-row>
    </slab-table-head>
    <slab-table-body>
      <slab-table-row>
        <slab-table-cell row-header>Driveway</slab-table-cell>
        <slab-table-cell>
          <slab-checkbox label="Driveway inspected" hide-label></slab-checkbox>
        </slab-table-cell>
      </slab-table-row>
    </slab-table-body>
  </slab-data-grid>
---

Data Grid is a [Table](/components/table/) that's a grid: a `[role=grid]`, the APG's data grid, that's moved through a cell at a time with the arrow keys rather than read like a document. Use it when the cells are things to do something with, such as check boxes, buttons, links and text fields, or when there are so many rows that tabbing past each control would take too long. Use Table when the data is there to be read.

It's built from Table's own parts, a Table Head, Body and Foot of Table Rows that hold Column Headers and Cells, and does everything Table does: `sortable` and [`resizable`](/components/table/#resizing-columns) Column Headers, row headers, and rows selected with check boxes when it's `selectable` or `multiple`. Its Cells are grid cells, `[role=gridcell]`, and it has `aria-multiselectable` while it's `multiple`. Name it as you would a Table, with `aria-labelledby` or `aria-label`.

## Focus

Tab reaches the Data Grid once, on the cell focus was last in, or on the first cell of the first row the first time, and Tab again leaves it. Clicking a cell makes it the one Tab comes back to.

A cell whose only control doesn't edit text, such as a sortable Column Header's button, a row's check box or a Checkbox, takes focus on that control, so Enter and Space use it at once. Any other cell takes focus itself. When it has controls, Enter or F2 moves focus to the first, Left and Right move between the cell and its controls, and Escape or F2 moves back to the cell. A control that edits text, such as a Text Field or a text `<input>`, keeps its arrow keys, Home and End, so the caret moves as usual, and Escape or F2 is the way out of it.

Every control in a cell is taken out of the page's Tab order with `tabindex="-1"`, including ones added later, so Tab leaves the Data Grid rather than stopping at each. `focus()` focuses the cell or control that Tab would.

Show which cell has focus with `:focus-visible` on Cells and Column Headers, and on `::part(selection-cell)` of a selectable Table Row's check box cell.

## Resizing columns

A `resizable` Column Header's resizer is one of its controls, so the Column Header takes focus itself. Enter or F2 moves focus to the resizer, or to the sort button of one that's `sortable`, with Right then moving to the resizer. The resizer keeps its arrow keys, Home and End to resize the column, and Escape or F2 moves back to the Column Header. Dragging it works as in a [Table](/components/table/#resizing-columns).

## Selecting rows

As in a Table, rows are selected with their check boxes when the Data Grid is `selectable` or `multiple`, which dispatches "change". From the keyboard, Shift with Space on a body row's cell selects or unselects its row, and Control or Command with A selects every enabled row, or none when they all are, when it's `multiple`. Both dispatch "change" too. See [Table](/components/table/#selecting-rows) for the rest.

## Nesting rows

Rows nest as in a [Table](/components/table/#nesting-rows), with a `level` on each row that's in another, and `expanded` and `expandable` on rows with children. Once any does, the Data Grid is a treegrid, `[role=treegrid]`, the APG's treegrid, and each body row has `aria-level`, `aria-posinset` and `aria-setsize`, and `aria-expanded` when it has children, so a screenreader says "Photos, expanded, level 2, 2 of 3".

<div class="stage">
<slab-styled-data-grid aria-label="Files">
  <slab-styled-table-head>
    <slab-styled-table-row>
      <slab-styled-table-column-header>Name</slab-styled-table-column-header>
      <slab-styled-table-column-header>Size</slab-styled-table-column-header>
      <slab-styled-table-column-header>Kind</slab-styled-table-column-header>
    </slab-styled-table-row>
  </slab-styled-table-head>
  <slab-styled-table-body>
    <slab-styled-table-row expanded>
      <slab-styled-table-cell row-header>Documents</slab-styled-table-cell>
      <slab-styled-table-cell>—</slab-styled-table-cell>
      <slab-styled-table-cell>Folder</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row level="2">
      <slab-styled-table-cell row-header>Taxes 2026.pdf</slab-styled-table-cell>
      <slab-styled-table-cell>2.1 MB</slab-styled-table-cell>
      <slab-styled-table-cell>PDF</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row level="2" expanded>
      <slab-styled-table-cell row-header>Photos</slab-styled-table-cell>
      <slab-styled-table-cell>—</slab-styled-table-cell>
      <slab-styled-table-cell>Folder</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row level="3">
      <slab-styled-table-cell row-header>Beach.jpg</slab-styled-table-cell>
      <slab-styled-table-cell>4.3 MB</slab-styled-table-cell>
      <slab-styled-table-cell>JPEG</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row level="3">
      <slab-styled-table-cell row-header>Hike.jpg</slab-styled-table-cell>
      <slab-styled-table-cell>3.8 MB</slab-styled-table-cell>
      <slab-styled-table-cell>JPEG</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row level="2">
      <slab-styled-table-cell row-header>Receipts</slab-styled-table-cell>
      <slab-styled-table-cell>—</slab-styled-table-cell>
      <slab-styled-table-cell>Folder</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row level="3">
      <slab-styled-table-cell row-header>Lunch.png</slab-styled-table-cell>
      <slab-styled-table-cell>220 KB</slab-styled-table-cell>
      <slab-styled-table-cell>PNG</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row>
      <slab-styled-table-cell row-header>Music</slab-styled-table-cell>
      <slab-styled-table-cell>—</slab-styled-table-cell>
      <slab-styled-table-cell>Folder</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row level="2">
      <slab-styled-table-cell row-header>Demo.mp3</slab-styled-table-cell>
      <slab-styled-table-cell>6.2 MB</slab-styled-table-cell>
      <slab-styled-table-cell>MP3</slab-styled-table-cell>
    </slab-styled-table-row>
    <slab-styled-table-row>
      <slab-styled-table-cell row-header>Notes.txt</slab-styled-table-cell>
      <slab-styled-table-cell>1 KB</slab-styled-table-cell>
      <slab-styled-table-cell>Text</slab-styled-table-cell>
    </slab-styled-table-row>
  </slab-styled-table-body>
</slab-styled-data-grid>
</div>

The toggle button is only for a pointer here. It's out of the Tab order and hidden from the accessibility tree, since the row says whether it's expanded, and the row header, or the first Cell when there's none, takes focus itself. There, Right expands a collapsed row and Left collapses an expanded one, swapped when it's right to left. Left on a row that isn't expanded, when the row header is its first cell, moves to its parent row. Otherwise Right and Left move between cells as usual, and Up and Down pass over the rows of a collapsed row. When the row with the cell Tab comes back to is collapsed away, Tab comes back to the row it's in.

## Moving rows

As in a Table, `reorderable` starts each row with a handle that drags it, as in the example above. The handle's cell is a cell like any other, which takes focus on the handle, and Control or Command with Shift and Up or Down moves the row focus is in, from any of its cells. See [Table](/components/table/#moving-rows) for the rest.

## Long grids

As in a Table, `virtual` lays out only the body rows in or near view, for a Data Grid with thousands. The arrow keys, Page Up and Page Down, and Control or Command with Home and End move to any row, and the Data Grid scrolls to it and renders it first. The row with the cell Tab comes back to stays in the accessibility tree when it's scrolled away from, so Tab still reaches the Data Grid. Give it a block size, since it scrolls. See [Table](/components/table/#long-tables) for the rest.

## Loading more

To load rows as they're scrolled to, listen for "loadmore" and set `busy` while you load, as on [Table](/components/table/#loading-more).

## Keyboard

| Key                                        | What it does                                                                                                                                       |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tab                                        | Moves focus into the Data Grid, to the cell focus was last in, and out of it again.                                                                |
| Right, Left                                | Moves to the next or previous cell in the row. From a control in a cell, moves between the cell and its controls. Swapped when it's right to left. |
| Right                                      | On a collapsed row's row header, expands it.                                                                                                       |
| Left                                       | On an expanded row's row header, collapses it. On a row header that's its row's first cell, otherwise, moves to the parent row.                    |
| Down, Up                                   | Moves to the cell below or above.                                                                                                                  |
| Home, End                                  | Moves to the first or last cell in the row.                                                                                                        |
| Control or Command with Home, End          | Moves to the first cell of the first row, or the last cell of the last row.                                                                        |
| Page Down, Page Up                         | Moves down or up by as many rows as fit in the window.                                                                                             |
| Enter, F2                                  | On a cell with controls, moves focus to its first control.                                                                                         |
| Escape, F2                                 | On a control in a cell, moves focus back to the cell.                                                                                              |
| Shift with Space                           | Selects or unselects the row, when the Data Grid is selectable.                                                                                    |
| Control or Command with A                  | Selects every row, or none when they all are, when the Data Grid is `multiple`.                                                                    |
| Control or Command with Shift and Down, Up | Moves the row focus is in past the next or previous one, when the Data Grid is `reorderable`.                                                      |
| Enter, Space                               | On a sortable Column Header, sorts its column. On a check box, checks or unchecks it.                                                              |
| Arrow keys, Home, End                      | On a Column Header's resizer, resizes its column, as in a [Table](/components/table/#keyboard).                                                    |
