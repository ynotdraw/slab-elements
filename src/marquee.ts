import Marquee from './marquee.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-marquee': Marquee;
  }
}

customElement('slab-marquee')(Marquee);

export { default } from './marquee.class.js';
