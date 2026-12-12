import ImageCompare from './image-compare.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-image-compare': ImageCompare;
  }
}

customElement('slab-image-compare')(ImageCompare);

export { default } from './image-compare.class.js';
