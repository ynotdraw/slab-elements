import Tour from './tour.class.js';
import customElement from './library/custom-element.js';
import './tour.step.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-tour': Tour;
  }
}

customElement('slab-tour')(Tour);

export { default } from './tour.class.js';
