import HoverCard from './hover-card.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-hover-card': HoverCard;
  }
}

customElement('slab-hover-card')(HoverCard);

export { default } from './hover-card.class.js';
