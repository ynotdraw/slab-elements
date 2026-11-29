import TableCell from './table.cell.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-table-cell': TableCell;
  }
}

customElement('slab-table-cell')(TableCell);

export { default } from './table.cell.class.js';
