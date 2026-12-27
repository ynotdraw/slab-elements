import {
  html,
  nothing,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property } from 'lit/decorators.js';
import { createRef, ref } from 'lit/directives/ref.js';
import LitElement from './library/lit-element.js';
import slab from './library/version.js';
import styles from './table.cell.styles.js';

/**
 * What its Table puts before the content of a row's row header, or first
 * Cell, once the Table's body rows make a tree. Not public API. Not marked
 * internal either, since `privateSetToggle()` names it in the published types.
 */
export interface TableCellToggle {
  busy: boolean;
  expanded: boolean;
  // Whether the toggle button is in the page's Tab order. It isn't in a Data
  // Grid, whose arrow keys expand and collapse the row from the Cell.
  isFocusable: boolean;
  isParent: boolean;
  label: string;
  level: number;
}

/**
 * A Table Cell with no visual styles: a `[role=cell]` in a Table Row, or a
 * `[role=rowheader]` with `row-header`.
 *
 * A row header names its row, as a Column Header names its column, so a
 * screenreader moving down a column reads each Cell with its row's header.
 * Make the Cell that says what the row is about, such as a name, the row
 * header.
 *
 * When its Table's body rows make a tree, the row header of each, or its
 * first Cell when it has none, starts with an indent for each row it's in,
 * and then a toggle button that expands and collapses the row, when it has
 * children, or an empty placeholder as wide, when it doesn't, so the content
 * lines up. The button has `aria-expanded`, is named "Expand" in English, and
 * shows a marker, ▸ or ▾, which an icon slotted into `toggle-icon` replaces.
 * In a Data Grid, the button is only for a pointer. It's hidden from the
 * accessibility tree and out of the Tab order, since the row says whether
 * it's expanded and the Cell's arrow keys expand and collapse it.
 *
 * @attr {boolean} [row-header=false] - Makes the Cell its row's header, like a `<th scope="row">`.
 *
 * @slot {Element | string} - The Cell's content
 * @slot {Element} [toggle-icon] - An icon to show in the toggle button, in place of its marker, when the Cell has one. The button is still named by its Table's toggle-label.
 *
 * @csspart marker - The marker in the toggle button, ▸ while collapsed and ▾ while expanded, or the icon slotted in its place
 * @csspart toggle - The button that expands and collapses the Cell's row, before its content, when the row has children
 * @csspart toggle-placeholder - Where the toggle button would be, when the Cell's row has no children, so the content lines up with that of rows that do
 *
 * @cssstate busy - While it has the toggle button and its row is `busy`, loading its children.
 * @cssstate expanded - While it has the toggle button and its row is expanded.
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

  // Private because it's only meant for a Data Grid, which leaves the toggle
  // button out of the cell's controls.
  get privateToggle(): HTMLButtonElement | undefined {
    return this.#toggleElementRef.value;
  }

  // Table, and "gridcell" in a Data Grid.
  privateSetRole(role: 'cell' | 'gridcell') {
    this.#role = role;
    this.#updateRole();
  }

  // Private because it's only meant to be called by its Table, which decides
  // which Cell of a row has the toggle button.
  privateSetToggle(toggle?: TableCellToggle) {
    if (JSON.stringify(toggle) !== JSON.stringify(this.#toggle)) {
      this.#toggle = toggle;
      this.requestUpdate();
    }
  }

  override render() {
    return html`${this.#renderToggle()}<slot>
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

    const isParent = this.#toggle?.isParent === true;

    this.#setState('busy', isParent && this.#toggle?.busy === true);
    this.#setState('expanded', isParent && this.#toggle?.expanded === true);
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }

  #internals = this.attachInternals();

  #role: 'cell' | 'gridcell' = 'cell';

  #toggle?: TableCellToggle;

  #toggleElementRef = createRef<HTMLButtonElement>();

  // Its row expands or collapses itself.
  #onToggleClick = () => {
    this.dispatchEvent(new Event('private-toggle', { bubbles: true }));
  };

  #renderToggle() {
    const toggle = this.#toggle;

    if (!toggle) {
      return nothing;
    }

    const indents = Array.from(
      { length: toggle.level - 1 },
      () =>
        html`<span aria-hidden="true" part="indent">
          <!-- One for each row the Cell's row is in, before its toggle button, when its Table's body rows make a tree. A design gives each a width. -->
        </span>`,
    );

    return html`${indents}${
      toggle.isParent
        ? html`<button
            aria-expanded=${toggle.expanded ? 'true' : 'false'}
            aria-hidden=${toggle.isFocusable ? 'false' : 'true'}
            aria-label=${toggle.label}
            part="toggle"
            tabindex=${toggle.isFocusable ? '0' : '-1'}
            type="button"
            @click=${this.#onToggleClick}
            ${ref(this.#toggleElementRef)}
          >
            <!-- The button that expands and collapses the Cell's row, before its content, when the row has children -->
            <span aria-hidden="true" part="marker">
              <!-- The marker in the toggle button, ▸ while collapsed and ▾ while expanded, or the icon slotted in its place -->
              <slot name="toggle-icon">
                <!--
                  An icon to show in the toggle button, in place of its marker, when the Cell has one. The button is still named by its Table's toggle-label.
                  @type {Element}
                -->
                ${toggle.expanded ? '▾' : '▸'}
              </slot>
            </span>
          </button>`
        : html`<span aria-hidden="true" part="toggle-placeholder">
            <!-- Where the toggle button would be, when the Cell's row has no children, so the content lines up with that of rows that do -->
          </span>`
    }`;
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  #updateRole() {
    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    this.setAttribute('role', this.rowHeader ? 'rowheader' : this.#role);
  }
}
