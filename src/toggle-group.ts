import ToggleGroup from './toggle-group.class.js';
import customElement from './library/custom-element.js';
import './toggle-group.button.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-toggle-group': ToggleGroup;
  }
}

customElement('slab-toggle-group')(ToggleGroup);

export { default } from './toggle-group.class.js';
