import Textarea from './textarea.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-textarea': Textarea;
  }
}

customElement('slab-textarea')(Textarea);

export { default } from './textarea.class.js';
