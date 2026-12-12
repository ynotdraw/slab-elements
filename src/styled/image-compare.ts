import { customElement } from 'lit/decorators.js';
import ImageCompare from '../image-compare.js';
import styles from './image-compare.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-image-compare': StyledImageCompare;
  }
}

/**
 * Image Compare, styled: two images in a raised box, split by a paper bar
 * with a round grip that turns ember while it's hovered, focused or dragged.
 */
@customElement('slab-styled-image-compare')
export default class StyledImageCompare extends ImageCompare {
  static override styles = [tokens, styles];
}
