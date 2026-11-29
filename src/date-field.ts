import DateField from './date-field.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-date-field': DateField;
  }
}

customElement('slab-date-field')(DateField);

export { default } from './date-field.class.js';
