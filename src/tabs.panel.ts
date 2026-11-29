import Panel from './tabs.panel.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-tabs-panel': Panel;
  }
}

customElement('slab-tabs-panel')(Panel);

export { default } from './tabs.panel.class.js';
