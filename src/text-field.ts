import TextField from './text-field.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-text-field': TextField;
  }
}

customElement('slab-text-field')(TextField);

export { default } from './text-field.class.js';
