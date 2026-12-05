import { customElement } from 'lit/decorators.js';
import DataGrid from '../data-grid.js';
import styles from './table.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-data-grid': StyledDataGrid;
  }
}

/**
 * Data Grid, styled: Table's ink-ruled rows in a bordered, raised box, built
 * from the styled Table's parts, whose cells draw an ember ring when focused.
 */
@customElement('slab-styled-data-grid')
export default class StyledDataGrid extends DataGrid {
  static override styles = [tokens, styles];
}
