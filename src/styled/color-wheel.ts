import { customElement } from 'lit/decorators.js';
import ColorWheel from '../color-wheel.js';
import styles from './color-wheel.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-color-wheel': StyledColorWheel;
  }
}

/**
 * Color Wheel, styled: a ring with a round thumb, filled with the hue it's on.
 */
@customElement('slab-styled-color-wheel')
export default class StyledColorWheel extends ColorWheel {
  static override styles = [tokens, styles];
}
