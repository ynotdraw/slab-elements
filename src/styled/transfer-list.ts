import { customElement } from 'lit/decorators.js';
import TransferList from '../transfer-list.js';
import styles from './transfer-list.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-transfer-list': StyledTransferList;
  }
}

/**
 * Transfer List, styled: its Listboxes side by side with the buttons stacked
 * between them, and one above the other with the buttons in a row where
 * there isn't room.
 */
@customElement('slab-styled-transfer-list')
export default class StyledTransferList extends TransferList {
  static override styles = [tokens, styles];
}
