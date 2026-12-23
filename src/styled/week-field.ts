import { customElement } from 'lit/decorators.js';
import WeekField from '../week-field.js';
import styles from './month-week-field.styles.js';
import textInput from './text-input.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-week-field': StyledWeekField;
  }
}

/**
 * Week Field, styled: Text Field's look, with the year input and the week
 * select side by side, each with a small label of its own, wrapping one above
 * the other when there's no room.
 */
@customElement('slab-styled-week-field')
export default class StyledWeekField extends WeekField {
  static override styles = [tokens, textInput, styles];
}
