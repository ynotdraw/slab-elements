import Autocomplete from './autocomplete.class.js';
import customElement from './library/custom-element.js';
import './option.js';
import './option-group.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-autocomplete': Autocomplete;
  }
}

customElement('slab-autocomplete')(Autocomplete);

export { default } from './autocomplete.class.js';
