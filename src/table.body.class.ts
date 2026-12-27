import {
  html,
  isServer,
  type CSSResultGroup,
  type CSSResultOrNative,
} from 'lit';
import { property } from 'lit/decorators.js';
import createElement from './library/create-element.js';
import LitElement from './library/lit-element.js';
import slab from './library/version.js';
import styles from './table.body.styles.js';

/**
 * A Table Body with no visual styles: a `[role=rowgroup]` around the body rows, holding the data.
 *
 * @slot {TableRow} - The body rows
 */
export default class TableBody extends LitElement {
  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override connectedCallback() {
    super.connectedCallback();

    // Its rows aren't laid out until a `virtual` Table says whether it's
    // virtual, in case the Table's definition loads after theirs. See
    // `Table.willUpdate()`. A Body is always its Table's child, so the
    // attribute can be read before the Table's defined.
    if (this.matches('[virtual] > *')) {
      this.#internals.states.add('private-held');
    }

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

  // Private because it's only meant for its Table, whose Virtualizer sizes
  // them while it's `virtual`. They're the room taken by the rows that aren't
  // rendered, before and after those that are.
  get privateSpacers(): [HTMLDivElement, HTMLDivElement] {
    return this.#spacers;
  }

  // Private for the same reason. Which of its spacers are laid out: the one
  // before its rows when it's the Table's first body, and the one after them
  // when it's the last, while the Table is `virtual`.
  privateSetVirtual(isBefore: boolean, isAfter: boolean) {
    const [before, after] = this.#spacers;

    // A state rather than an update, so the Table can measure the rows it's
    // about to lay out right away.
    this.#internals.states.delete('private-held');

    before.style.display = isBefore ? 'table-row' : 'none';
    after.style.display = isAfter ? 'table-row' : 'none';
  }

  override render() {
    // The spacers are always there, rather than rendered only while
    // virtualized, so the Virtualizer can size them without waiting for an
    // update.
    return html`${this.#spacers[0]}<slot>
        <!--
        The body rows
        @type {TableRow}
      --> </slot
      >${this.#spacers[1]}`;
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }

  #internals = this.attachInternals();

  #spacers: [HTMLDivElement, HTMLDivElement] = [
    TableBody.#createSpacer('before'),
    TableBody.#createSpacer('after'),
  ];

  // Hidden from the accessibility tree, which has room only for rows in a
  // row group.
  static #createSpacer(side: 'after' | 'before') {
    const spacer = createElement('div');

    // A server has none to set up.
    /* v8 ignore next 3 */
    if (isServer) {
      return spacer;
    }

    spacer.ariaHidden = 'true';
    spacer.dataset.spacer = side;

    // Laid out, as a row, only while its Table is virtual, since an empty row
    // would otherwise add to a Table's border spacing.
    spacer.style.display = 'none';

    // An empty row is given no height in some browsers, so it has a cell.
    spacer.append(document.createElement('div'));

    return spacer;
  }
}
