import Carousel from './carousel.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-carousel': Carousel;
  }
}

customElement('slab-carousel')(Carousel);

export { default } from './carousel.class.js';
