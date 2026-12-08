import Timer from './timer.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-timer': Timer;
  }
}

customElement('slab-timer')(Timer);

export { default } from './timer.class.js';
