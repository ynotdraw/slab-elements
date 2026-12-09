import { customElement } from 'lit/decorators.js';
// A Body first, so one in a `virtual` Table holds its rows before they and
// their Cells are defined. Giving thousands of laid-out rows and Cells their
// shadow roots takes seconds. See `Table.willUpdate()`.
import './table.body.js';
import TableRow from '../table.row.js';
import styles from './table.row.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-table-row': StyledTableRow;
  }
}

/**
 * Table Row, styled: a thin ash rule below each row but the last. In a selectable Table, a square check box, and chalk behind a selected row.
 */
@customElement('slab-styled-table-row')
export default class StyledTableRow extends TableRow {
  static override styles = [tokens, styles];
}
