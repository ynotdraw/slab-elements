import { customElement } from 'lit/decorators.js';
import NavigationTreeItem from '../navigation-tree.item.js';
import styles from './navigation-tree.item.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-navigation-tree-item': StyledNavigationTreeItem;
  }
}

/**
 * Navigation Tree Item, styled: a rounded row with a chevron button at its
 * end, its children indented along a rule, and the current page tinted
 * ember.
 */
@customElement('slab-styled-navigation-tree-item')
export default class StyledNavigationTreeItem extends NavigationTreeItem {
  static override styles = [tokens, styles];
}
