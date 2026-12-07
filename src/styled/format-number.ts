import { customElement } from 'lit/decorators.js';
import FormatNumber from '../format-number.js';
import styles from './format-number.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-format-number': StyledFormatNumber;
  }
}

/**
 * Format Number, styled: the text it sits in, with figures of one width, so numbers
 * that change don't jostle what's beside them.
 */
@customElement('slab-styled-format-number')
export default class StyledFormatNumber extends FormatNumber {
  static override styles = [tokens, styles];
}
