import ColorWheel from './color-wheel.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-color-wheel': ColorWheel;
  }
}

customElement('slab-color-wheel')(ColorWheel);

export { default } from './color-wheel.class.js';
