import ColorSlider from './color-slider.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-color-slider': ColorSlider;
  }
}

customElement('slab-color-slider')(ColorSlider);

export { default } from './color-slider.class.js';
