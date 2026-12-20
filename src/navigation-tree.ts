import NavigationTree from './navigation-tree.class.js';
import customElement from './library/custom-element.js';
import './navigation-tree.item.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-navigation-tree': NavigationTree;
  }
}

customElement('slab-navigation-tree')(NavigationTree);

export { default } from './navigation-tree.class.js';
