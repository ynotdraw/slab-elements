import FileDrop from './file-drop.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-file-drop': FileDrop;
  }
}

customElement('slab-file-drop')(FileDrop);

export { default } from './file-drop.class.js';
