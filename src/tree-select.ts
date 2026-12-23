import customElement from './library/custom-element.js';
import TreeSelect from './tree-select.class.js';
import './tree.item.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-tree-select': TreeSelect;
  }
}

customElement('slab-tree-select')(TreeSelect);

export { default } from './tree-select.class.js';
