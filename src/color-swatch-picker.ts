import ColorSwatchPicker from './color-swatch-picker.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-color-swatch-picker': ColorSwatchPicker;
  }
}

customElement('slab-color-swatch-picker')(ColorSwatchPicker);

export { default } from './color-swatch-picker.class.js';
