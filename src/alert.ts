import Alert from './alert.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-alert': Alert;
  }
}

customElement('slab-alert')(Alert);

export { default } from './alert.class.js';
