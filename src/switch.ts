import Switch from './switch.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-switch': Switch;
  }
}

customElement('slab-switch')(Switch);

export { default } from './switch.class.js';
