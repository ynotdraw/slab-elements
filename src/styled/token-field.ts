import { customElement } from 'lit/decorators.js';
import TokenField from '../token-field.js';
import textInput from './text-input.styles.js';
import styles from './token-field.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-token-field': StyledTokenField;
  }
}

/**
 * Token Field, styled: Text Field's look around its text, with tokens tinted
 * ember behind their text and its Options in Combobox's panel.
 */
@customElement('slab-styled-token-field')
export default class StyledTokenField extends TokenField {
  static override styles = [tokens, textInput, styles];
}
