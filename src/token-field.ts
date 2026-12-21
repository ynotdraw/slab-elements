import TokenField from './token-field.class.js';
import customElement from './library/custom-element.js';
import './option.js';
import './option-group.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-token-field': TokenField;
  }
}

customElement('slab-token-field')(TokenField);

export { default } from './token-field.class.js';
