import CheckboxGroup from './checkbox-group.class.js';
import customElement from './library/custom-element.js';
import './checkbox.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-checkbox-group': CheckboxGroup;
  }
}

customElement('slab-checkbox-group')(CheckboxGroup);

export { default } from './checkbox-group.class.js';
