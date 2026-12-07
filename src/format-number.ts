import FormatNumber from './format-number.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-format-number': FormatNumber;
  }
}

customElement('slab-format-number')(FormatNumber);

export { default } from './format-number.class.js';
