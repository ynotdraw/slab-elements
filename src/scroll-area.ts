import ScrollArea from './scroll-area.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-scroll-area': ScrollArea;
  }
}

customElement('slab-scroll-area')(ScrollArea);

export { default } from './scroll-area.class.js';
