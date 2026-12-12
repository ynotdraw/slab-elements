import { customElement } from 'lit/decorators.js';
import Marquee from '../marquee.js';
import styles from './marquee.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-marquee': StyledMarquee;
  }
}

/**
 * Marquee, styled: a bordered strip whose items are spaced apart and fade
 * out at either edge, with a square button before it to stop and start it.
 */
@customElement('slab-styled-marquee')
export default class StyledMarquee extends Marquee {
  static override styles = [tokens, styles];
}
