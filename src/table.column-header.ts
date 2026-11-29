import TableColumnHeader from './table.column-header.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-table-column-header': TableColumnHeader;
  }
}

customElement('slab-table-column-header')(TableColumnHeader);

export { default } from './table.column-header.class.js';
