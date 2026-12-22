import { customElement } from 'lit/decorators.js';
import WizardPanel from '../wizard.panel.js';
import styles from './wizard.panel.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-wizard-panel': StyledWizardPanel;
  }
}

/**
 * Wizard Panel, styled: its fields stacked with room between them, and the
 * same focus ring as everything else when it's focused itself.
 */
@customElement('slab-styled-wizard-panel')
export default class StyledWizardPanel extends WizardPanel {
  static override styles = [tokens, styles];
}
