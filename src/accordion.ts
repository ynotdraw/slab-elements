import Accordion from './accordion.class.js';
import customElement from './library/custom-element.js';
import './disclosure.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-accordion': Accordion;
  }
}

customElement('slab-accordion')(Accordion);

export { default } from './accordion.class.js';
