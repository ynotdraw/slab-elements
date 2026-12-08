import { customElement } from 'lit/decorators.js';
import ColorSlider from '../color-slider.js';
import styles from './color-slider.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-color-slider': StyledColorSlider;
  }
}

/**
 * Color Slider, styled: a bordered track with Range Slider's brick-shaped thumb, filled with the color it's on.
 */
@customElement('slab-styled-color-slider')
export default class StyledColorSlider extends ColorSlider {
  static override styles = [tokens, styles];
}
