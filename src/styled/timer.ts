import { customElement } from 'lit/decorators.js';
import Timer from '../timer.js';
import styles from './timer.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-timer': StyledTimer;
  }
}

/**
 * Timer, styled: large display figures of one width, so the digits don't
 * jostle as they change, in ember once it has ended.
 */
@customElement('slab-styled-timer')
export default class StyledTimer extends Timer {
  static override styles = [tokens, styles];
}
