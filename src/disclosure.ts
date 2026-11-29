import Disclosure from './disclosure.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-disclosure': Disclosure;
  }
}

customElement('slab-disclosure')(Disclosure);

export { default } from './disclosure.class.js';
