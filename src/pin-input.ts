import PinInput from './pin-input.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-pin-input': PinInput;
  }
}

customElement('slab-pin-input')(PinInput);

export { default } from './pin-input.class.js';
