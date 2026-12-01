import DropZone from './drop-zone.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-drop-zone': DropZone;
  }
}

customElement('slab-drop-zone')(DropZone);

export { default } from './drop-zone.class.js';
