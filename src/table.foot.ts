import TableFoot from './table.foot.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-table-foot': TableFoot;
  }
}

customElement('slab-table-foot')(TableFoot);

export { default } from './table.foot.class.js';
