import FormatBytes from './format-bytes.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-format-bytes': FormatBytes;
  }
}

customElement('slab-format-bytes')(FormatBytes);

export { default } from './format-bytes.class.js';
