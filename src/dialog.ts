import Dialog from './dialog.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-dialog': Dialog;
  }
}

customElement('slab-dialog')(Dialog);

export { default } from './dialog.class.js';
