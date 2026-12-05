import DataGrid from './data-grid.class.js';
import customElement from './library/custom-element.js';
import './table.body.js';
import './table.cell.js';
import './table.column-header.js';
import './table.foot.js';
import './table.head.js';
import './table.row.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-data-grid': DataGrid;
  }
}

customElement('slab-data-grid')(DataGrid);

export { default } from './data-grid.class.js';
