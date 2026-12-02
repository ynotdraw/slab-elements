import Draggable from './draggable.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-draggable': Draggable;
  }
}

customElement('slab-draggable')(Draggable);

export { default } from './draggable.class.js';
