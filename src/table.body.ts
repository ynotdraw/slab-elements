import TableBody from './table.body.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-table-body': TableBody;
  }
}

customElement('slab-table-body')(TableBody);

export { default } from './table.body.class.js';
