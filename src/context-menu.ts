import ContextMenu from './context-menu.class.js';
import customElement from './library/custom-element.js';
import './menu.group.js';
import './menu.item.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-context-menu': ContextMenu;
  }
}

customElement('slab-context-menu')(ContextMenu);

export { default } from './context-menu.class.js';
