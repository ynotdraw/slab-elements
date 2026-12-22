import Wizard from './wizard.class.js';
import customElement from './library/custom-element.js';
import './wizard.panel.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-wizard': Wizard;
  }
}

customElement('slab-wizard')(Wizard);

export { default } from './wizard.class.js';
