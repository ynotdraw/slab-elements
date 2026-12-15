import { customElement } from 'lit/decorators.js';
import ImageCrop from '../image-crop.js';
import styles from './image-crop.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-image-crop': StyledImageCrop;
  }
}

/**
 * Image Crop, styled: the image shaded outside a bordered area, with square
 * handles at its corners and bars along its edges.
 */
@customElement('slab-styled-image-crop')
export default class StyledImageCrop extends ImageCrop {
  static override styles = [tokens, styles];
}
