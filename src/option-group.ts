import OptionGroup from './option-group.class.js';
import customElement from './library/custom-element.js';
import './option.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-option-group': OptionGroup;
  }
}

customElement('slab-option-group')(OptionGroup);

export { default } from './option-group.class.js';
