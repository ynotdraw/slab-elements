import ToggleGroupButton from './toggle-group.button.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-toggle-group-button': ToggleGroupButton;
  }
}

customElement('slab-toggle-group-button')(ToggleGroupButton);

export { default } from './toggle-group.button.class.js';
