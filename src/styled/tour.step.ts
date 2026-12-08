import { customElement } from 'lit/decorators.js';
import TourStep from '../tour.step.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-tour-step': StyledTourStep;
  }
}

/**
 * Tour Step, styled: nothing of its own. Its Tour's dialog sets the type
 * and the room around it.
 */
@customElement('slab-styled-tour-step')
export default class StyledTourStep extends TourStep {
  static override styles = [tokens];
}
