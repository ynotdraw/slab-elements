import PasswordField from './password-field.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-password-field': PasswordField;
  }
}

customElement('slab-password-field')(PasswordField);

export { default } from './password-field.class.js';
