import Field from './field.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-field': Field;
  }
}

customElement('slab-field')(Field);

export { default } from './field.class.js';
