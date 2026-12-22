import MonthField from './month-field.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-month-field': MonthField;
  }
}

customElement('slab-month-field')(MonthField);

export { default } from './month-field.class.js';
