import MediaControls from './media-controls.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-media-controls': MediaControls;
  }
}

customElement('slab-media-controls')(MediaControls);

export { default } from './media-controls.class.js';
