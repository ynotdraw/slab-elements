import { customElement } from 'lit/decorators.js';
import MonthField from '../month-field.js';
import styles from './month-week-field.styles.js';
import textInput from './text-input.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-month-field': StyledMonthField;
  }
}

/**
 * Month Field, styled: Text Field's look, with the month select and the year
 * input side by side, each with a small label of its own, wrapping one above
 * the other when there's no room.
 */
@customElement('slab-styled-month-field')
export default class StyledMonthField extends MonthField {
  static override styles = [tokens, textInput, styles];
}
