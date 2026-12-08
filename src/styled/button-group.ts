import { customElement } from 'lit/decorators.js';
import ButtonGroup from '../button-group.js';
import styles from './button-group.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-button-group': StyledButtonGroup;
  }
}

/**
 * Button Group, styled: a raised bar of buttons, with an ink rule between
 * each.
 */
@customElement('slab-styled-button-group')
export default class StyledButtonGroup extends ButtonGroup {
  static override styles = [tokens, styles];
}
