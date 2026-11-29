import Feed from './feed.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-feed': Feed;
  }
}

customElement('slab-feed')(Feed);

export { default } from './feed.class.js';
