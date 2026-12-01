import { customElement } from 'lit/decorators.js';
import DateTimePicker from '../date-time-picker.js';
import datePicker from './date-picker.styles.js';
import dateTimeField from './date-time-field.styles.js';
import styles from './date-time-picker.styles.js';
import textInput from './text-input.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-date-time-picker': StyledDateTimePicker;
  }
}

/**
 * Date Time Picker, styled: Date Time Field's look, with Date Picker's
 * calendar button butted against the input and its styled Calendar in a
 * raised popover below, with the time input under the Calendar.
 */
@customElement('slab-styled-date-time-picker')
export default class StyledDateTimePicker extends DateTimePicker {
  static override styles = [
    tokens,
    textInput,
    dateTimeField,
    datePicker,
    styles,
  ];
}
