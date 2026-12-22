import { customElement } from 'lit/decorators.js';
import Lightbox from '../lightbox.js';
import styles from './lightbox.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-lightbox': StyledLightbox;
  }
}

/**
 * Lightbox, styled: the whole viewport, nearly black, with the label and a
 * counter, zoom and close buttons across the top, and round Previous and Next
 * buttons over the image's sides.
 */
@customElement('slab-styled-lightbox')
export default class StyledLightbox extends Lightbox {
  static override styles = [tokens, styles];
}
