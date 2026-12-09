import SignaturePad from './signature-pad.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-signature-pad': SignaturePad;
  }
}

customElement('slab-signature-pad')(SignaturePad);

export { default } from './signature-pad.class.js';
