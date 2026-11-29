import Option from './option.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-option': Option;
  }
}

customElement('slab-option')(Option);

export { default } from './option.class.js';
