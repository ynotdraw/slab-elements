import ImageCrop from './image-crop.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-image-crop': ImageCrop;
  }
}

customElement('slab-image-crop')(ImageCrop);

export { default } from './image-crop.class.js';
