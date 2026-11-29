import AlertDialog from './alert-dialog.class.js';
import customElement from './library/custom-element.js';
import './dialog.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-alert-dialog': AlertDialog;
  }
}

customElement('slab-alert-dialog')(AlertDialog);

export { default } from './alert-dialog.class.js';
