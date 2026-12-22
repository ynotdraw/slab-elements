import Lightbox from './lightbox.class.js';
import customElement from './library/custom-element.js';
import './dialog.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-lightbox': Lightbox;
  }
}

customElement('slab-lightbox')(Lightbox);

export { default } from './lightbox.class.js';
