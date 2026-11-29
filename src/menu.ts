import Menu from './menu.class.js';
import customElement from './library/custom-element.js';
import './menu.group.js';
import './menu.item.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-menu': Menu;
  }
}

customElement('slab-menu')(Menu);

export { default } from './menu.class.js';
