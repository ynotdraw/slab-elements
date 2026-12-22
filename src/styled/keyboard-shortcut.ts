import { customElement } from 'lit/decorators.js';
import KeyboardShortcut from '../keyboard-shortcut.js';
import styles from './keyboard-shortcut.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-keyboard-shortcut': StyledKeyboardShortcut;
  }
}

/**
 * Keyboard Shortcut, styled: each key a small cap of chalk.
 */
@customElement('slab-styled-keyboard-shortcut')
export default class StyledKeyboardShortcut extends KeyboardShortcut {
  static override styles = [tokens, styles];
}
