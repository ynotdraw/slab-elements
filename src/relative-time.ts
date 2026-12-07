import RelativeTime from './relative-time.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-relative-time': RelativeTime;
  }
}

customElement('slab-relative-time')(RelativeTime);

export { default } from './relative-time.class.js';
