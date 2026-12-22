import { customElement } from 'lit/decorators.js';
import Wizard from '../wizard.js';
import styles from './wizard.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-wizard': StyledWizard;
  }
}

/**
 * Wizard, styled: its Steps above the current panel, and Back and Next
 * buttons below it, split to either end, with Next in ink.
 */
@customElement('slab-styled-wizard')
export default class StyledWizard extends Wizard {
  static override styles = [tokens, styles];
}
