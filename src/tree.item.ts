import TreeItem from './tree.item.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-tree-item': TreeItem;
  }
}

customElement('slab-tree-item')(TreeItem);

export { default } from './tree.item.class.js';
