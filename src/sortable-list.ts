import SortableList from './sortable-list.class.js';
import customElement from './library/custom-element.js';
import './sortable-list.item.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-sortable-list': SortableList;
  }
}

customElement('slab-sortable-list')(SortableList);

export { default } from './sortable-list.class.js';
