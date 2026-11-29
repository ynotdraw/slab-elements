import Radio from './radio-group.radio.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-radio-group-radio': Radio;
  }
}

customElement('slab-radio-group-radio')(Radio);

export { default } from './radio-group.radio.class.js';
