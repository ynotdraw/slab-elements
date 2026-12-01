import { customElement } from 'lit/decorators.js';
import DropZone from '../drop-zone.js';
import styles from './drop-zone.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-drop-zone': StyledDropZone;
  }
}

/**
 * Drop Zone, styled: a dashed outline around a column of what's in it. It
 * turns ember while something it would take is dragged, and fills with chalk
 * while that's over it.
 */
@customElement('slab-styled-drop-zone')
export default class StyledDropZone extends DropZone {
  static override styles = [tokens, styles];
}
