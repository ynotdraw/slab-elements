import { customElement } from 'lit/decorators.js';
import SignaturePad from '../signature-pad.js';
import styles from './signature-pad.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-signature-pad': StyledSignaturePad;
  }
}

/**
 * Signature Pad, styled: a bordered pad with a line to sign on, inked in the
 * page's text color, and a Clear button beside its description.
 */
@customElement('slab-styled-signature-pad')
export default class StyledSignaturePad extends SignaturePad {
  static override styles = [tokens, styles];
}
