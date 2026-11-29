import Slider from './slider.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-slider': Slider;
  }
}

customElement('slab-slider')(Slider);

export { default } from './slider.class.js';
