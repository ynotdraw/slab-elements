import { customElement } from 'lit/decorators.js';
import Highlight from '../highlight.js';
import styles from './highlight.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-highlight': StyledHighlight;
  }
}

/**
 * Highlight, styled: its matches washed in ember, in the text's own color.
 */
@customElement('slab-styled-highlight')
export default class StyledHighlight extends Highlight {
  static override styles = [tokens, styles];
}
