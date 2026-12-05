---
'slab-elements': minor
---

Adds Data Grid, `<slab-data-grid>`: a Table that's an APG data grid, moved through a cell at a time with the arrow keys, whose cells can hold controls such as buttons, check boxes and text fields. It's built from Table's own Head, Body, Foot, Row, Column Header and Cell, and sorts and selects rows as Table does.

Tab reaches it once and leaves it again. The arrow keys, Home, End, Page Up and Page Down move between cells. A cell whose only control doesn't edit text focuses that control. Any other cell with controls takes focus itself, Enter or F2 moves into its controls, and Escape or F2 moves back out. Shift with Space selects a row, and Control or Command with A selects every row when it's `multiple`.
