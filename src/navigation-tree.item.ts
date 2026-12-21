import NavigationTreeItem from './navigation-tree.item.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-navigation-tree-item': NavigationTreeItem;
  }
}

customElement('slab-navigation-tree-item')(NavigationTreeItem);

export { default } from './navigation-tree.item.class.js';
