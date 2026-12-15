import FloatingPanel from './floating-panel.class.js';
import customElement from './library/custom-element.js';
import './dialog.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-floating-panel': FloatingPanel;
  }
}

customElement('slab-floating-panel')(FloatingPanel);

export { default } from './floating-panel.class.js';
