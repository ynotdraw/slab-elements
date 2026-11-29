import Popover from './popover.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-popover': Popover;
  }

  // TypeScript's DOM types don't know `showPopover()`'s options yet.
  interface HTMLElement {
    showPopover(options?: { source?: HTMLElement }): void;
  }
}

customElement('slab-popover')(Popover);

export { default } from './popover.class.js';
