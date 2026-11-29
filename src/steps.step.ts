import Step from './steps.step.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-steps-step': Step;
  }
}

customElement('slab-steps-step')(Step);

export { default } from './steps.step.class.js';
