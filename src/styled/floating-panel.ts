import { customElement } from 'lit/decorators.js';
import FloatingPanel from '../floating-panel.js';
import styles from './floating-panel.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-floating-panel': StyledFloatingPanel;
  }
}

/**
 * Floating Panel, styled: a small paper window under an ink title bar, with a
 * grip in the bar that moves it and diagonal lines in its bottom corner that
 * resize it.
 */
@customElement('slab-styled-floating-panel')
export default class StyledFloatingPanel extends FloatingPanel {
  static override styles = [tokens, styles];
}
