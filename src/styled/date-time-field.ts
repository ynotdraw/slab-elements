import { customElement } from 'lit/decorators.js';
import DateTimeField from '../date-time-field.js';
import styles from './date-time-field.styles.js';
import textInput from './text-input.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-date-time-field': StyledDateTimeField;
  }
}

/**
 * Date Time Field, styled: Text Field's look, with the browser's own picker,
 * and the time zone select beside the input with a small label of its own,
 * wrapping below it when there's no room.
 */
@customElement('slab-styled-date-time-field')
export default class StyledDateTimeField extends DateTimeField {
  static override styles = [tokens, textInput, styles];
}
