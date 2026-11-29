import ColorPicker from './color-picker.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-color-picker': ColorPicker;
  }
}

customElement('slab-color-picker')(ColorPicker);

export { default } from './color-picker.class.js';
