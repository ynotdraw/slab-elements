import { customElement } from 'lit/decorators.js';
import ColorSwatchPicker from '../color-swatch-picker.js';
import styles from './color-swatch-picker.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-color-swatch-picker': StyledColorSwatchPicker;
  }
}

/**
 * Color Swatch Picker, styled: square swatches in a row, with a ring around the selected one.
 */
@customElement('slab-styled-color-swatch-picker')
export default class StyledColorSwatchPicker extends ColorSwatchPicker {
  static override styles = [tokens, styles];
}
