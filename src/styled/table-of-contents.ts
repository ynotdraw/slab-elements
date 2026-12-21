import { customElement } from 'lit/decorators.js';
import TableOfContents from '../table-of-contents.js';
import styles from './table-of-contents.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-table-of-contents': StyledTableOfContents;
  }
}

/**
 * Table of Contents, styled: muted links along a hairline, with the one to the
 * section being read tinted ember and in bold.
 */
@customElement('slab-styled-table-of-contents')
export default class StyledTableOfContents extends TableOfContents {
  static override styles = [tokens, styles];
}
