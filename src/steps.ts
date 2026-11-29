import Steps from './steps.class.js';
import customElement from './library/custom-element.js';
import './steps.step.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-steps': Steps;
  }
}

customElement('slab-steps')(Steps);

export { default } from './steps.class.js';
