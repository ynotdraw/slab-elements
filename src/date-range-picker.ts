import DateRangePicker from './date-range-picker.class.js';
import customElement from './library/custom-element.js';
import './calendar.js';
import './date-range-field.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-date-range-picker': DateRangePicker;
  }
}

customElement('slab-date-range-picker')(DateRangePicker);

export { default } from './date-range-picker.class.js';
