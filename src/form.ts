import Form from './form.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-form': Form;
  }
}

customElement('slab-form')(Form);

export { default } from './form.class.js';
