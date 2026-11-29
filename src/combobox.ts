import Combobox from './combobox.class.js';
import customElement from './library/custom-element.js';
import './option.js';
import './option-group.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-combobox': Combobox;
  }
}

customElement('slab-combobox')(Combobox);

export { default } from './combobox.class.js';
