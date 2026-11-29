import SearchField from './search-field.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-search-field': SearchField;
  }
}

customElement('slab-search-field')(SearchField);

export { default } from './search-field.class.js';
