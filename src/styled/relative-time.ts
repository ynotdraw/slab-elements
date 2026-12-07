import { customElement } from 'lit/decorators.js';
import RelativeTime from '../relative-time.js';
import styles from './relative-time.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-relative-time': StyledRelativeTime;
  }
}

/**
 * Relative Time, styled: the text it sits in, with figures of one width, so numbers
 * that change don't jostle what's beside them.
 */
@customElement('slab-styled-relative-time')
export default class StyledRelativeTime extends RelativeTime {
  static override styles = [tokens, styles];
}
