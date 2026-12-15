import { customElement } from 'lit/decorators.js';
import QrCode from '../qr-code.js';
import styles from './qr-code.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-qr-code': StyledQrCode;
  }
}

/**
 * QR Code, styled: near-black on white in both themes, so it scans, inside
 * the border every other piece has.
 */
@customElement('slab-styled-qr-code')
export default class StyledQrCode extends QrCode {
  static override styles = [tokens, styles];
}
