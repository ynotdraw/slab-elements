import RadioGroup from './radio-group.class.js';
import customElement from './library/custom-element.js';
import './radio-group.radio.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-radio-group': RadioGroup;
  }
}

customElement('slab-radio-group')(RadioGroup);

export { default } from './radio-group.class.js';
