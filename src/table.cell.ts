import TableCell from './table.cell.class.js';
import customElement from './library/custom-element.js';
// A Body first, so one in a `virtual` Table holds its rows before they and
// their Cells are defined. Giving thousands of laid-out rows and Cells their
// shadow roots takes seconds. See `Table.willUpdate()`.
import './table.body.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-table-cell': TableCell;
  }
}

customElement('slab-table-cell')(TableCell);

export { default } from './table.cell.class.js';
