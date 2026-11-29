import MenuGroup from './menu.group.class.js';
import customElement from './library/custom-element.js';
import './menu.item.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-menu-group': MenuGroup;
  }
}

customElement('slab-menu-group')(MenuGroup);

export { default } from './menu.group.class.js';
