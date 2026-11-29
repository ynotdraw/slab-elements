import DateTimeField from './date-time-field.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-date-time-field': DateTimeField;
  }
}

customElement('slab-date-time-field')(DateTimeField);

export { default } from './date-time-field.class.js';
