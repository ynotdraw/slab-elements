import Progress from './progress.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-progress': Progress;
  }
}

customElement('slab-progress')(Progress);

export { default } from './progress.class.js';
