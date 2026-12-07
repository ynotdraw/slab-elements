import { customElement } from 'lit/decorators.js';
import Autocomplete from '../autocomplete.js';
import listbox from './listbox.styles.js';
import textInput from './text-input.styles.js';
import styles from './autocomplete.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-autocomplete': StyledAutocomplete;
  }
}

/**
 * Autocomplete, styled: Text Field's input above Listbox's ink-bordered box of
 * Options, sharing a border.
 */
@customElement('slab-styled-autocomplete')
export default class StyledAutocomplete extends Autocomplete {
  static override styles = [tokens, listbox, textInput, styles];
}
