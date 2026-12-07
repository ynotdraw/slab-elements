import { customElement } from 'lit/decorators.js';
import FormatDate from '../format-date.js';
import styles from './format-date.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-format-date': StyledFormatDate;
  }
}

/**
 * Format Date, styled: the text it sits in, with figures of one width, so numbers
 * that change don't jostle what's beside them.
 */
@customElement('slab-styled-format-date')
export default class StyledFormatDate extends FormatDate {
  static override styles = [tokens, styles];
}
