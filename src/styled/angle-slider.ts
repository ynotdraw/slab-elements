import { customElement } from 'lit/decorators.js';
import AngleSlider from '../angle-slider.js';
import styles from './angle-slider.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-angle-slider': StyledAngleSlider;
  }
}

/**
 * Angle Slider, styled: a ringed dial with a needle out to a round thumb, and
 * the angle in its center.
 */
@customElement('slab-styled-angle-slider')
export default class StyledAngleSlider extends AngleSlider {
  static override styles = [tokens, styles];
}
