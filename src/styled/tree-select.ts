import { customElement } from 'lit/decorators.js';
import TreeSelect from '../tree-select.js';
import selectStyles from './select.styles.js';
import styles from './tree-select.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-tree-select': StyledTreeSelect;
  }
}

/**
 * Tree Select, styled the way Select is: Text Field's box with a chevron that
 * turns over when it opens, and its Tree in a panel that casts a hard shadow.
 */
@customElement('slab-styled-tree-select')
export default class StyledTreeSelect extends TreeSelect {
  static override styles = [tokens, selectStyles, styles];
}
