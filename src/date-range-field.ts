import DateRangeField from './date-range-field.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-date-range-field': DateRangeField;
  }
}

customElement('slab-date-range-field')(DateRangeField);

export { default } from './date-range-field.class.js';
