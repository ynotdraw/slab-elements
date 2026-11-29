import Tree from './tree.class.js';
import customElement from './library/custom-element.js';
import './tree.item.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-tree': Tree;
  }
}

customElement('slab-tree')(Tree);

export { default } from './tree.class.js';
