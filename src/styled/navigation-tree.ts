import { customElement } from 'lit/decorators.js';
import NavigationTree from '../navigation-tree.js';
import styles from './navigation-tree.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-navigation-tree': StyledNavigationTree;
  }
}

/**
 * Navigation Tree, styled: a sidebar of links in the body font, no wider
 * than a sidebar, with no box of its own.
 */
@customElement('slab-styled-navigation-tree')
export default class StyledNavigationTree extends NavigationTree {
  static override styles = [tokens, styles];
}
