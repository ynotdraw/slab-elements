import AngleSlider from './angle-slider.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-angle-slider': AngleSlider;
  }
}

customElement('slab-angle-slider')(AngleSlider);

export { default } from './angle-slider.class.js';
