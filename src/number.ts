import NumberField from './number.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-number': NumberField;
  }
}

customElement('slab-number')(NumberField);

export { default } from './number.class.js';
