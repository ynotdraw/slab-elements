import Highlight from './highlight.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-highlight': Highlight;
  }
}

customElement('slab-highlight')(Highlight);

export { default } from './highlight.class.js';
