import { customElement } from 'lit/decorators.js';
import FormatBytes from '../format-bytes.js';
import styles from './format-bytes.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-format-bytes': StyledFormatBytes;
  }
}

/**
 * Format Bytes, styled: the text it sits in, with figures of one width, so numbers
 * that change don't jostle what's beside them.
 */
@customElement('slab-styled-format-bytes')
export default class StyledFormatBytes extends FormatBytes {
  static override styles = [tokens, styles];
}
