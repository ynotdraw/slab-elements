import SortableListItem from './sortable-list.item.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-sortable-list-item': SortableListItem;
  }
}

customElement('slab-sortable-list-item')(SortableListItem);

export { default } from './sortable-list.item.class.js';
