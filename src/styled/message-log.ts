import { customElement } from 'lit/decorators.js';
import MessageLog from '../message-log.js';
import styles from './message-log.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-message-log': StyledMessageLog;
  }
}

/**
 * Message Log, styled: a bordered panel of chat bubbles, the user's own on
 * the inline end in ember, with a pill button floating over the bottom to
 * jump back to the newest message.
 */
@customElement('slab-styled-message-log')
export default class StyledMessageLog extends MessageLog {
  static override styles = [tokens, styles];
}
