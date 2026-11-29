import Rating from './rating.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-rating': Rating;
  }
}

customElement('slab-rating')(Rating);

export { default } from './rating.class.js';
