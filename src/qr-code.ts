import QrCode from './qr-code.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-qr-code': QrCode;
  }
}

customElement('slab-qr-code')(QrCode);

export { default } from './qr-code.class.js';
