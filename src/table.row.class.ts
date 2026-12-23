import {
  html,
  LitElement,
  nothing,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import slab from './library/version.js';
import { type Rendering } from './library/virtualizer.js';
import TableCell from './table.cell.class.js';
import styles from './table.row.styles.js';

/**
 * What its Table has a row put before its Cells while the Table is
 * selectable: a check box in a body row, the select-all check box or a named
 * header in a head row, and an empty Cell in a foot row, so the columns line
 * up. Not public API. Not marked internal either, since `privateSetSelection()`
 * names it in the published types, and `stripInternal` would leave it out.
 */
export type TableRowSelection =
  | { kind: 'cell'; role: 'cell' | 'gridcell' }
  | { kind: 'header'; label: string }
  | { kind: 'row'; label: (row: string) => string; role: 'cell' | 'gridcell' }
  | {
      kind: 'select-all';
      checked: boolean;
      disabled: boolean;
      indeterminate: boolean;
      label: string;
    };

/**
 * Where its Table has put a body row in the tree its rows make, once any of
 * them has a `level` or is `expandable`. Not public API. Not marked internal
 * either, for the same reason as `TableRowSelection`.
 */
export interface TableRowTree {
  // Whether its Table is a treegrid, as a Data Grid is once its rows nest,
  // which `aria-expanded`, `aria-level`, `aria-posinset` and `aria-setsize`
  // on a row need. ARIA has no way for a table's row to say it.
  isTreegrid: boolean;
  // A row it's in is collapsed.
  isHidden: boolean;
  isParent: boolean;
  level: number;
  parent?: TableRow;
  position: number;
  size: number;
}

/**
 * A Table Row with no visual styles: a `[role=row]` of Column Headers or
 * Cells, in a Table Head, Body or Foot.
 *
 * In a `selectable` Table, each body row starts with a Cell holding a check
 * box that selects it, named "Select" and its row header's text. The head
 * row starts with a Column Header holding a check box that selects every row,
 * when the Table is `multiple`, and the foot row with an empty Cell, so the
 * columns line up. A selected row has `aria-selected="true"`.
 *
 * Its Table sets `:state(selectable)` on each body row while it's selectable.
 * The row sets `:state(disabled)` and `:state(selected)` itself.
 *
 * A body row with a `level` of 2 or more is a child of the nearest row above
 * it with a lower one, as in a file browser, and is hidden while that row is
 * collapsed. Rows stay flat in the markup, one after another, as they're laid
 * out. A row with children, or that's `expandable`, has a toggle button in its
 * row header, or its first Cell, that expands and collapses it. The row
 * dispatches "toggle" when it does, as a native `<details>` does. Load the
 * children of an `expandable` row then, and add them after it. In a Data
 * Grid, which is then a treegrid, the row has `aria-expanded`, `aria-level`,
 * `aria-posinset` and `aria-setsize`, which ARIA doesn't allow in a table. Set
 * `busy` while you load an `expandable` row's children, as on a Tree Item. It
 * sets `:state(parent)`, `:state(expanded)` and `:state(busy)`, as a Tree
 * Item does.
 *
 * @attr {boolean} [busy=false] - Its children are loading. A screenreader waits until it's unset, as `aria-busy` says.
 * @attr {boolean} [disabled=false] - Can't be selected.
 * @attr {boolean} [expandable=false] - Has children that haven't been added yet, so it has a toggle button without them. Add them when it dispatches "toggle".
 * @attr {boolean} [expanded=false] - Whether its children are shown, when it has any.
 * @attr {number} [level=1] - How deep it is in the tree its Table's body rows make. A row with a higher one, right after it, is its child.
 * @attr {boolean} [selected=false] - Like Option's, the attribute is the default state and the property is the current one. Style `:state(selected)` rather than `[selected]`.
 *
 * @slot {TableCell | TableColumnHeader} - The row's Cells, or its Column Headers
 *
 * @csspart checkbox - The check box, a native `<input type="checkbox">`: the row's own in a body row, or the head row's, which selects every row, when its Table is `multiple`
 * @csspart selection-cell - Holds the check box, before the row's Cells, while its Table is selectable. In a head row it's a Column Header, and in a foot row it's empty
 * @csspart selection-label - Names the column of check boxes, visually hidden, when its Table is selectable but not multiple
 *
 * @cssstate busy - While it's `busy`, loading its children.
 * @cssstate disabled - While it's disabled.
 * @cssstate expanded - While it's expanded, showing its children.
 * @cssstate parent - While it has children, or is `expandable`.
 * @cssstate selectable - While its Table is selectable, on a body row.
 * @cssstate selected - While it's selected.
 *
 * @fires {ToggleEvent} toggle - When it expands or collapses, as a `ToggleEvent` with `oldState` and `newState`, as a native `<details>` does. It bubbles, so its Table hears it. Load the children of one that's `expandable` here.
 *
 * @prop {boolean} selectable - Set by its Table, on a body row.
 */
export default class TableRow extends LitElement {
  /**
   * Its children are loading. A screenreader waits until it's unset, as
   * `aria-busy` says.
   */
  @property({ reflect: true, type: Boolean })
  busy = false;

  /**
   * Can't be selected.
   */
  @property({ reflect: true, type: Boolean })
  disabled = false;

  /**
   * Has children that haven't been added yet, so it has a toggle button
   * without them. Add them when it dispatches "toggle".
   */
  @property({ reflect: true, type: Boolean })
  expandable = false;

  /**
   * Whether its children are shown, when it has any.
   */
  @property({ reflect: true, type: Boolean })
  expanded = false;

  /**
   * How deep it is in the tree its Table's body rows make. A row with a
   * higher one, right after it, is its child.
   */
  @property({ type: Number })
  level = 1;

  /**
   * Set by its Table, on a body row.
   */
  @property({ attribute: false, type: Boolean })
  selectable = false;

  /**
   * Like Option's, the attribute is the default state and the property is the
   * current one. Style `:state(selected)` rather than `[selected]`.
   */
  @property({ type: Boolean })
  selected = false;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override connectedCallback() {
    super.connectedCallback();

    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    this.setAttribute('role', 'row');

    // The check box's name comes from the row header's text.
    this.#observer.observe(this, {
      characterData: true,
      childList: true,
      subtree: true,
    });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer.disconnect();

    // Out of its Table's tree, so it isn't left hidden in another Table.
    this.privateSetTree();
  }

  override firstUpdated() {
    // Announced rather than left to its Table's MutationObserver because a row
    // whose definition loads after its Table's upgrades in place, and an
    // upgrade isn't a change to the Table's child list.
    this.dispatchEvent(new Event('private-connected', { bubbles: true }));
  }

  // Private because it's only meant for a Data Grid, which moves focus to it
  // as one of the row's cells.
  get privateSelectionCell(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(
      '[part~="selection-cell"]',
    );
  }

  // Private because it's only meant for a Data Grid, which moves through rows
  // with its arrow keys and expands and collapses them.
  get privateTree(): TableRowTree | undefined {
    return this.#tree;
  }

  // Private because it's only meant for a Data Grid, which leaves the Cells of
  // a row its `virtual` Table hasn't rendered as they are until it is.
  get privateIsUnrendered(): boolean {
    return this.#internals.states.has('private-unrendered');
  }

  // Private because it's only meant to be called by the Virtualizer of a
  // `virtual` Table. Whether it's laid out, which `virtual` reserves for the
  // body rows in or near view.
  privateSetRendering(rendering: Rendering) {
    this.#setState('private-unrendered', rendering === 'unrendered');
    this.#setState('private-offscreen', rendering === 'offscreen');
  }

  // Private because it's only meant to be called by its Table, which decides
  // what goes before the row's Cells.
  privateSetSelection(selection?: TableRowSelection) {
    const isSame =
      JSON.stringify(selection) === JSON.stringify(this.#selection) &&
      // Functions aren't in JSON.
      (selection?.kind !== 'row' ||
        this.#selection?.kind !== 'row' ||
        selection.label === this.#selection.label);

    if (!isSame) {
      this.#selection = selection;
      this.requestUpdate();
    }
  }

  // Private because it's only meant to be called by its Table, which says
  // where the row is in the tree its rows make, or `undefined` when they
  // don't make one.
  privateSetTree(tree?: TableRowTree) {
    // The parent compared on its own, since an element isn't JSON.
    const isSame =
      tree?.parent === this.#tree?.parent &&
      JSON.stringify({ ...tree, parent: undefined }) ===
        JSON.stringify({ ...this.#tree, parent: undefined });

    if (!isSame) {
      this.#tree = tree;
      this.#updateTree();
    }
  }

  override render() {
    return html`${this.#renderSelection()}<slot>
        <!--
        The row's Cells, or its Column Headers
        @type {TableCell | TableColumnHeader}
      -->
      </slot>`;
  }

  override updated(changes: PropertyValues<this>) {
    if (changes.has('selected') || changes.has('selectable')) {
      // A row is only selected or not when its Table can select.
      if (this.selectable) {
        this.setAttribute('aria-selected', this.selected ? 'true' : 'false');
      } else {
        this.removeAttribute('aria-selected');
      }

      this.#setState('selectable', this.selectable);
      this.#setState('selected', this.selected);
    }

    if (changes.has('selected')) {
      // Its Table selects one at a time, unless it's `multiple`, and needs to
      // know when one is selected other than by the user.
      this.dispatchEvent(
        new Event('private-selected-change', { bubbles: true }),
      );
    }

    // As a native `<details>` does, though not as it's first rendered.
    if (changes.has('expanded') && changes.get('expanded') !== undefined) {
      this.dispatchEvent(
        new ToggleEvent('toggle', {
          bubbles: true,
          composed: true,
          newState: this.expanded ? 'open' : 'closed',
          oldState: this.expanded ? 'closed' : 'open',
        }),
      );
    }

    if (
      changes.has('busy') ||
      changes.has('expandable') ||
      changes.has('expanded') ||
      changes.has('level')
    ) {
      this.#updateTree();

      // Its Table hides and shows the rows in it, and gives it a toggle button.
      this.dispatchEvent(new Event('private-tree-change', { bubbles: true }));
    }

    if (changes.has('disabled')) {
      this.#setState('disabled', this.disabled);

      // Its Table's select-all check box only counts enabled rows.
      this.dispatchEvent(
        new Event('private-disabled-change', { bubbles: true }),
      );
    }
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }

  constructor() {
    super();
    this.addEventListener('private-toggle', this.#onToggle);
  }

  #internals = this.attachInternals();

  #observer = new MutationObserver(() => {
    if (this.#selection?.kind === 'row') {
      this.requestUpdate();
    }
  });

  #selection?: TableRowSelection;

  // Whether Shift was held when the check box was clicked, which "change"
  // doesn't say.
  #shiftKey = false;

  #tree?: TableRowTree;

  // The row header's text, or the first Cell's when there's no row header.
  get #name() {
    const cells = [...this.children].filter(
      (child): child is TableCell => child instanceof TableCell,
    );

    const cell = cells.find(({ rowHeader }) => rowHeader) ?? cells.at(0);

    return (cell?.textContent ?? '').replaceAll(/\s+/g, ' ').trim();
  }

  #onCheckboxChange = (event: Event) => {
    const { checked } = event.target as HTMLInputElement;

    this.dispatchEvent(
      new CustomEvent('private-select', {
        bubbles: true,
        detail: { checked, shiftKey: this.#shiftKey },
      }),
    );
  };

  #onCheckboxClick = (event: MouseEvent) => {
    this.#shiftKey = event.shiftKey;
  };

  // A native check box's "input" is composed, so it would leave the shadow
  // root and look like the row's own. Its Table dispatches "change" instead.
  #onCheckboxInput = (event: Event) => {
    event.stopPropagation();
  };

  #onSelectAllChange = () => {
    this.dispatchEvent(new Event('private-select-all', { bubbles: true }));
  };

  // From the toggle button its Table put in one of its Cells.
  #onToggle = (event: Event) => {
    event.stopPropagation();
    this.expanded = !this.expanded;
  };

  #renderSelection() {
    const selection = this.#selection;

    if (!selection) {
      return nothing;
    }

    if (selection.kind === 'cell') {
      return html`<div part="selection-cell" role=${selection.role}>
        <!-- @ignore -->
      </div>`;
    }

    if (selection.kind === 'header') {
      return html`<div part="selection-cell" role="columnheader">
        <!-- @ignore -->
        <span part="selection-label">
          <!-- Names the column of check boxes, visually hidden, when its Table is selectable but not multiple -->
          ${selection.label}
        </span>
      </div>`;
    }

    if (selection.kind === 'select-all') {
      return html`<div part="selection-cell" role="columnheader">
        <!-- @ignore -->
        <input
          aria-label=${selection.label}
          part="checkbox"
          type="checkbox"
          .checked=${live(selection.checked)}
          ?disabled=${selection.disabled}
          .indeterminate=${live(selection.indeterminate)}
          @change=${this.#onSelectAllChange}
          @input=${this.#onCheckboxInput}
        />
      </div>`;
    }

    return html`<div part="selection-cell" role=${selection.role}>
      <!--
        Holds the check box, before the row's Cells, while its Table is selectable. In a head row it's a Column Header, and in a foot row it's empty
      -->
      <input
        aria-label=${selection.label(this.#name).trim()}
        part="checkbox"
        type="checkbox"
        .checked=${live(this.selected)}
        ?disabled=${this.disabled}
        @change=${this.#onCheckboxChange}
        @click=${this.#onCheckboxClick}
        @input=${this.#onCheckboxInput}
      />
    </div>`;
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  #updateTree() {
    const tree = this.#tree;
    const isParent = tree?.isParent === true;

    const treegrid = tree?.isTreegrid ? tree : undefined;

    const attributes = {
      'aria-busy': this.busy ? 'true' : null,
      'aria-expanded': treegrid?.isParent ? String(this.expanded) : null,
      'aria-level': treegrid ? String(treegrid.level) : null,
      'aria-posinset': treegrid ? String(treegrid.position) : null,
      'aria-setsize': treegrid ? String(treegrid.size) : null,
    };

    for (const [name, value] of Object.entries(attributes)) {
      if (value === null) {
        this.removeAttribute(name);
      } else if (this.getAttribute(name) !== value) {
        this.setAttribute(name, value);
      }
    }

    this.#setState('busy', this.busy);
    this.#setState('expanded', isParent && this.expanded);
    this.#setState('parent', isParent);
    this.#setState('private-hidden', tree?.isHidden === true);
  }
}
