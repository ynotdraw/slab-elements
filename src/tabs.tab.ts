import Tab from './tabs.tab.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-tabs-tab': Tab;
  }
}

customElement('slab-tabs-tab')(Tab);

export { default } from './tabs.tab.class.js';
