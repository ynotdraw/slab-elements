import TableRow from './table.row.class.js';
import customElement from './library/custom-element.js';
// A Body first, so one in a `virtual` Table holds its rows before they and
// their Cells are defined. Giving thousands of laid-out rows and Cells their
// shadow roots takes seconds. See `Table.willUpdate()`.
import './table.body.js';
import './table.cell.js';

export type * from './table.row.class.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-table-row': TableRow;
  }
}

customElement('slab-table-row')(TableRow);

export { default } from './table.row.class.js';
