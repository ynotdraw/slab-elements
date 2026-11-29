import Select from './select.class.js';
import customElement from './library/custom-element.js';
import './option.js';
import './option-group.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-select': Select;
  }
}

customElement('slab-select')(Select);

export { default } from './select.class.js';
