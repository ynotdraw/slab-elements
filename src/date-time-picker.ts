import DateTimePicker from './date-time-picker.class.js';
import customElement from './library/custom-element.js';
import './calendar.js';
import './date-time-field.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-date-time-picker': DateTimePicker;
  }
}

customElement('slab-date-time-picker')(DateTimePicker);

export { default } from './date-time-picker.class.js';
