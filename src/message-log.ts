import MessageLog from './message-log.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-message-log': MessageLog;
  }
}

customElement('slab-message-log')(MessageLog);

export { default } from './message-log.class.js';
