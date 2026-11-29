import MenuItem from './menu.item.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-menu-item': MenuItem;
  }
}

customElement('slab-menu-item')(MenuItem);

export { default } from './menu.item.class.js';
