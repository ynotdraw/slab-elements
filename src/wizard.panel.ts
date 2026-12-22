import WizardPanel from './wizard.panel.class.js';
import customElement from './library/custom-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-wizard-panel': WizardPanel;
  }
}

customElement('slab-wizard-panel')(WizardPanel);

export { default } from './wizard.panel.class.js';
