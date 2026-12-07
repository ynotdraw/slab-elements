import ColorArea from './color-area.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-color-area': ColorArea;
  }
}

customElement('slab-color-area')(ColorArea);

export { default } from './color-area.class.js';
