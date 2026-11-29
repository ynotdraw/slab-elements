import Menubar from './menubar.class.js';
import customElement from './library/custom-element.js';
import './menu.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-menubar': Menubar;
  }
}

customElement('slab-menubar')(Menubar);

export { default } from './menubar.class.js';
