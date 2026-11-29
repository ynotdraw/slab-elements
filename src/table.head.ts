import TableHead from './table.head.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-table-head': TableHead;
  }
}

customElement('slab-table-head')(TableHead);

export { default } from './table.head.class.js';
