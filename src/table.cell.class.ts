import {
  html,
  LitElement,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property } from 'lit/decorators.js';
import slab from './library/version.js';
import styles from './table.cell.styles.js';

/**
 * A Table Cell with no visual styles: a `[role=cell]` in a Table Row, or a
 * `[role=rowheader]` with `row-header`.
 *
 * A row header names its row, as a Column Header names its column, so a
 * screenreader moving down a column reads each Cell with its row's header.
 * Make the Cell that says what the row is about, such as a name, the row
 * header.
 *
 * @attr {boolean} [row-header=false] - Makes the Cell its row's header, like a `<th scope="row">`.
 *
 * @slot {Element | string} - The Cell's content
 */
export default class TableCell extends LitElement {
  /**
   * Makes the Cell its row's header, like a `<th scope="row">`.
   */
  @property({ attribute: 'row-header', reflect: true, type: Boolean })
  rowHeader = false;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override firstUpdated() {
    // Announced so its Table, which may have updated before the Cell's
    // definition loaded, tells it its role.
    this.dispatchEvent(new Event('private-connected', { bubbles: true }));
  }

  // Table, and "gridcell" in a Data Grid.
  privateSetRole(role: 'cell' | 'gridcell') {
    this.#role = role;
    this.#updateRole();
  }

  override render() {
    return html`<slot>
      <!--
        The Cell's content
        @type {Element | string}
      -->
    </slot>`;
  }

  // Private because it's only meant to be called by its Table: "cell" in a

  override updated(changes: PropertyValues<this>) {
    if (changes.has('rowHeader')) {
      this.#updateRole();
    }
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles?: CSSResultGroup,
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles ?? []]);
  }

  #role: 'cell' | 'gridcell' = 'cell';

  #updateRole() {
    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    this.setAttribute('role', this.rowHeader ? 'rowheader' : this.#role);
  }
}
