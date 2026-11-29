import DatePicker from './date-picker.class.js';
import customElement from './library/custom-element.js';
import './calendar.js';
import './date-field.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-date-picker': DatePicker;
  }
}

customElement('slab-date-picker')(DatePicker);

export { default } from './date-picker.class.js';
