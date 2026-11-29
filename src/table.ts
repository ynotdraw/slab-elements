import Table from './table.class.js';
import customElement from './library/custom-element.js';
import './table.body.js';
import './table.column-header.js';
import './table.head.js';
import './table.row.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-table': Table;
  }
}

customElement('slab-table')(Table);

export { default } from './table.class.js';
