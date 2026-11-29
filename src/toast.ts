import Toast from './toast.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-toast': Toast;
  }
}

customElement('slab-toast')(Toast);

export { default } from './toast.class.js';
