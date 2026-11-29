import Tabs from './tabs.class.js';
import customElement from './library/custom-element.js';
import './tabs.panel.js';
import './tabs.tab.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-tabs': Tabs;
  }
}

customElement('slab-tabs')(Tabs);

export { default } from './tabs.class.js';
