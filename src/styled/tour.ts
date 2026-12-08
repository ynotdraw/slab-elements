import { customElement } from 'lit/decorators.js';
import Tour from '../tour.js';
import styles from './tour.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-tour': StyledTour;
  }
}

/**
 * Tour, styled: a paper panel with an ink border and a hard shadow, as
 * Popover's is, with its buttons in a row along the bottom, and an ember
 * outline around the step's anchor.
 */
@customElement('slab-styled-tour')
export default class StyledTour extends Tour {
  static override styles = [tokens, styles];
}
