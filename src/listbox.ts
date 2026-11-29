import Listbox from './listbox.class.js';
import customElement from './library/custom-element.js';
import './option.js';
import './option-group.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-listbox': Listbox;
  }
}

customElement('slab-listbox')(Listbox);

export { default } from './listbox.class.js';
