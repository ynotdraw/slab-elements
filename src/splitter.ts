import Splitter from './splitter.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-splitter': Splitter;
  }
}

customElement('slab-splitter')(Splitter);

export { default } from './splitter.class.js';
