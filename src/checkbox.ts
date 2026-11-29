import Checkbox from './checkbox.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-checkbox': Checkbox;
  }
}

customElement('slab-checkbox')(Checkbox);

export { default } from './checkbox.class.js';
