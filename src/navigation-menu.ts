import NavigationMenu from './navigation-menu.class.js';
import customElement from './library/custom-element.js';
import './navigation-menu.item.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-navigation-menu': NavigationMenu;
  }
}

customElement('slab-navigation-menu')(NavigationMenu);

export { default } from './navigation-menu.class.js';
