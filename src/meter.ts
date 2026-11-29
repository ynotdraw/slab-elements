import Meter from './meter.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-meter': Meter;
  }
}

customElement('slab-meter')(Meter);

export { default } from './meter.class.js';
