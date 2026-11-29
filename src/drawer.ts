import Drawer from './drawer.class.js';
import customElement from './library/custom-element.js';
import './dialog.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-drawer': Drawer;
  }
}

customElement('slab-drawer')(Drawer);

export { default } from './drawer.class.js';
