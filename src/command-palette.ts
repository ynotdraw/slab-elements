import CommandPalette from './command-palette.class.js';
import customElement from './library/custom-element.js';
import './dialog.js';
import './option.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-command-palette': CommandPalette;
  }
}

customElement('slab-command-palette')(CommandPalette);

export { default } from './command-palette.class.js';
