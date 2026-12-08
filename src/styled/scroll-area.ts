import { customElement } from 'lit/decorators.js';
import ScrollArea from '../scroll-area.js';
import styles from './scroll-area.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-scroll-area': StyledScrollArea;
  }
}

/**
 * Scroll Area, styled: a raised box whose thin ink thumbs show while it's
 * hovered, focused or scrolled, and fade away after.
 */
@customElement('slab-styled-scroll-area')
export default class StyledScrollArea extends ScrollArea {
  static override styles = [tokens, styles];
}
