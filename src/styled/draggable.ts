import { customElement } from 'lit/decorators.js';
import Draggable from '../draggable.js';
import styles from './draggable.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-draggable': StyledDraggable;
  }
}

/**
 * Draggable, styled: a raised card with a dotted grip at its start. It's
 * lifted and outlined in ember while it's picked up or dragged.
 */
@customElement('slab-styled-draggable')
export default class StyledDraggable extends Draggable {
  static override styles = [tokens, styles];
}
