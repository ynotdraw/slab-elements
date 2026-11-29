import Editable from './editable.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-editable': Editable;
  }
}

customElement('slab-editable')(Editable);

export { default } from './editable.class.js';
