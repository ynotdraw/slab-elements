import GridListItem from './grid-list.item.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-grid-list-item': GridListItem;
  }
}

customElement('slab-grid-list-item')(GridListItem);

export { default } from './grid-list.item.class.js';
