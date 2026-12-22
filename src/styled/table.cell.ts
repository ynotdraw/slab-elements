import { customElement } from 'lit/decorators.js';
// A Body first, so one in a `virtual` Table holds its rows before they and
// their Cells are defined. Giving thousands of laid-out rows and Cells their
// shadow roots takes seconds. See `Table.willUpdate()`.
import './table.body.js';
import TableCell from '../table.cell.js';
import styles from './table.cell.styles.js';
import tokens from './tokens.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-styled-table-cell': StyledTableCell;
  }
}

/**
 * Table Cell, styled: roomy padding, semibold as a row header, and a chevron toggle with indents when its Table's rows nest.
 */
@customElement('slab-styled-table-cell')
export default class StyledTableCell extends TableCell {
  static override styles = [tokens, styles];
}
