import NavigationMenuItem from './navigation-menu.item.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-navigation-menu-item': NavigationMenuItem;
  }
}

customElement('slab-navigation-menu-item')(NavigationMenuItem);

export { default } from './navigation-menu.item.class.js';
