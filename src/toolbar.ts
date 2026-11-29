import Toolbar from './toolbar.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-toolbar': Toolbar;
  }
}

customElement('slab-toolbar')(Toolbar);

export { default } from './toolbar.class.js';
