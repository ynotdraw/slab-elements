import {
  html,
  LitElement,
  type CSSResultGroup,
  type CSSResultOrNative,
} from 'lit';
import { property } from 'lit/decorators.js';
import slab from './library/version.js';
import customElement from './library/custom-element.js';
import styles from './table.head.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'slab-table-head': TableHead;
  }
}

/**
 * A Table Head with no visual styles: a `[role=rowgroup]` around the header rows, such as the row of Column Headers. It goes first in its Table, wherever it is in the markup, as a `<thead>` does.
 *
 * @slot {TableRow} - The header rows
 */
@customElement('slab-table-head')
export default class TableHead extends LitElement {
  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override connectedCallback() {
    super.connectedCallback();

    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    this.setAttribute('role', 'rowgroup');
  }

  override firstUpdated() {
    // Its Table tells its rows whether they're body, head or foot rows from
    // the group they're in. A group whose definition loads after its rows
    // upgrades in place, which isn't a change to the Table's child list, so
    // it says so.
    this.dispatchEvent(new Event('private-connected', { bubbles: true }));
  }

  override render() {
    return html`<slot>
      <!--
        The header rows
        @type {TableRow}
      -->
    </slot>`;
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles?: CSSResultGroup,
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles ?? []]);
  }
}
