import CopyButton from './copy-button.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-copy-button': CopyButton;
  }
}

customElement('slab-copy-button')(CopyButton);

export { default } from './copy-button.class.js';
