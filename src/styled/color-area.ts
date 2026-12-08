import { customElement } from 'lit/decorators.js';
import ColorArea from '../color-area.js';
import styles from './color-area.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-color-area': StyledColorArea;
  }
}

/**
 * Color Area, styled: a bordered area with a round thumb, filled with the color it's on.
 */
@customElement('slab-styled-color-area')
export default class StyledColorArea extends ColorArea {
  static override styles = [tokens, styles];
}
