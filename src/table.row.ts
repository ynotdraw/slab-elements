import TableRow from './table.row.class.js';
import customElement from './library/custom-element.js';
import './table.cell.js';

export type * from './table.row.class.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-table-row': TableRow;
  }
}

customElement('slab-table-row')(TableRow);

export { default } from './table.row.class.js';
