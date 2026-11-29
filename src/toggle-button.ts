import ToggleButton from './toggle-button.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-toggle-button': ToggleButton;
  }
}

customElement('slab-toggle-button')(ToggleButton);

export { default } from './toggle-button.class.js';
