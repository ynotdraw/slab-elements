import TourStep from './tour.step.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-tour-step': TourStep;
  }
}

customElement('slab-tour-step')(TourStep);

export { default } from './tour.step.class.js';
