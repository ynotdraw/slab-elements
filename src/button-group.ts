import ButtonGroup from './button-group.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-button-group': ButtonGroup;
  }
}

customElement('slab-button-group')(ButtonGroup);

export { default } from './button-group.class.js';
