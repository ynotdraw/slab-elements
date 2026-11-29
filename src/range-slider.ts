import RangeSlider from './range-slider.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-range-slider': RangeSlider;
  }
}

customElement('slab-range-slider')(RangeSlider);

export { default } from './range-slider.class.js';
