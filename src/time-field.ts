import TimeField from './time-field.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-time-field': TimeField;
  }
}

customElement('slab-time-field')(TimeField);

export { default } from './time-field.class.js';
