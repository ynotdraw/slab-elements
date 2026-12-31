import {
  html,
  LitElement,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property } from 'lit/decorators.js';
import { when } from 'lit/directives/when.js';
import { createRef, ref } from 'lit/directives/ref.js';
import slab from './library/version.js';
import StringsController, {
  reorderStrings,
  tableStrings,
} from './library/strings.js';
import Virtualizer from './library/virtualizer.js';
import TableBody from './table.body.class.js';
import TableCell from './table.cell.class.js';
import TableColumnHeader from './table.column-header.class.js';
import TableFoot from './table.foot.class.js';
import TableHead from './table.head.class.js';
import TableRow, {
  type TableRowReorder,
  type TableRowSelection,
  type TableRowTree,
} from './table.row.class.js';
import LoadMoreController from './library/load-more.js';
import ReorderController, {
  type MovedAnnouncement,
} from './library/reorder.js';
import styles from './table.styles.js';

// Controls whose arrow keys move a caret or change a value, so they're theirs.
const editingSelector =
  'input:not([type="button"], [type="checkbox"], [type="color"], [type="file"], [type="image"], [type="radio"], [type="reset"], [type="submit"]), select, textarea, [contenteditable]:not([contenteditable="false"])';

// Only when it changes, since a `virtual` Table sets one on each of
// thousands of rows.
function setAttribute(
  element: HTMLElement,
  name: string,
  value: number | null,
) {
  const string = value === null ? null : String(value);

  if (element.getAttribute(name) !== string) {
    if (string === null) {
      element.removeAttribute(name);
    } else {
      element.setAttribute(name, string);
    }
  }
}

/**
 * A Table with no visual styles: a `[role=table]` of rows and columns, laid
 * out like a native `<table>`, with Column Headers that can sort.
 *
 * A native `<table>` can only hold its own elements, so a component that
 * renders rows or cells can't go in one. Table and its parts can: a Table
 * Head, Body and Foot, each with Table Rows, which hold Column Headers or
 * Cells. Each is laid out as the element it stands for, so columns size to
 * fit their content, and each has that element's role.
 *
 * Name the Table with `aria-labelledby`, pointing at a heading or caption
 * near it, or with `aria-label`.
 *
 * Clicking a `sortable` Column Header sorts its column and dispatches "sort"
 * from it. Table makes every other Column Header unsorted first, so only one
 * column is sorted at a time. Sorting the rows is yours.
 *
 * Rows aren't selected unless `selectable` or `multiple` is set. `multiple`
 * allows more than one, and needs no `selectable`. Then each body row starts
 * with a check box that selects it, and Table dispatches "change" when the
 * user checks or unchecks one. Without `multiple`, checking one unchecks the
 * rest. With `multiple`, the head row's check box selects every enabled row,
 * or none when they all are, and Shift with a click selects every row from
 * the one last checked to the clicked one.
 *
 * With `reorderable`, the user moves body rows. Each row starts with a
 * handle, a `<button>`: drag it and drop the row before or after another in
 * its Table Body. Or, with focus anywhere in a body row, hold Control or
 * Command and Shift and press Up or Down to move it past the row beside it.
 * The row is moved in the DOM, dispatches "move", and screenreaders are told
 * where it is now, such as "Paint moved to position 2 of 3". Change what
 * they're told with `movedLabel`, and the handle's name with
 * `reorderRowLabel`. Touch doesn't drag, so the page can still be scrolled
 * by touch. Sorting by a column puts the rows in another order, so a
 * `sortable` Column Header and `reorderable` rarely go together.
 *
 * To load rows as they're scrolled to, add more when it dispatches
 * "loadmore", which it does as its end nears the user's view, whatever
 * scrolls, and set `busy` while you load them. While it's busy, it's
 * `aria-busy`, so screenreaders wait, what's in the `loading` slot shows below
 * the rows, and it doesn't ask again. When there's nothing more, add nothing
 * and leave `busy` unset. It asks again only once the end is scrolled away
 * from and back to. Style it while it's loading through `:state(busy)`.
 *
 * It's a table, not a grid: it's read rather than moved through with the
 * arrow keys, and the only things in it that take focus are a sortable Column
 * Header's button, the check boxes of a selectable Table, and whatever you put
 * in a Cell. Data Grid is the same, as a grid.
 *
 * Body rows can nest, as in a file browser, with a `level` on each row that's
 * a child of another. The rows stay flat in the markup, each child after its
 * parent. A row with children, or that's `expandable`, gets a toggle button,
 * named by `toggle-label`, at the start of its row header, or its first Cell,
 * and its children are hidden while it's collapsed. A parent row dispatches
 * "toggle" as it expands and collapses. A screenreader hears whether a row's
 * expanded from its toggle button. ARIA has no way for a table's rows to say
 * how deep they are, so when that matters to someone who can't see the
 * indents, use a Data Grid, which is then a treegrid whose rows say it.
 *
 * With `virtual`, only the body rows in or near view are laid out, for a
 * Table with thousands. The Table scrolls, so give it a block size, and lays
 * its Head, Body and Foot out as a table in `::part(table)`. It gets
 * `aria-rowcount` and each row `aria-rowindex`, so screenreaders still count
 * every row.
 *
 * @attr {boolean} [busy=false] - More is loading. A screenreader waits until it's unset, as `aria-busy` says, and the `loading` slot shows at the end. "loadmore" isn't dispatched while it's set.
 * @attr {string} [instructions-label] - Describes each handle to screenreaders while it's `reorderable`, with the keys that move a row. "To move the row…" in English when unset.
 * @attr {boolean} [multiple=false] - Whether more than one row can be selected, with a check box in the head row that selects every row. Rows are selectable when it's set, without `selectable`.
 * @attr {string} [reorder-label] - Names the column of handles while it's `reorderable`. "Reorder" in English when unset.
 * @attr {boolean} [reorderable=false] - Lets the user move body rows, by dragging a handle at the start of each or with the keyboard.
 * @attr {string} [select-all-label] - Names the head row's check box when `multiple`. "Select all" in English when unset.
 * @attr {boolean} [selectable=false] - Whether a row can be selected, with a check box at its start.
 * @attr {string} [selection-label] - Names the column of check boxes when the Table is `selectable` but not `multiple`, and so has no select-all check box. "Selection" in English when unset.
 * @attr {string} [toggle-label] - Names the toggle button that expands and collapses a row with children. "Expand" in English when unset. The button's `aria-expanded` says whether it is.
 * @attr {boolean} [virtual=false] - Lays out only the body rows in or near view, for a Table with thousands. The Table scrolls, so give it a block size. Rows are taken to be the same height as each other.
 *
 * @slot {TableBody | TableFoot | TableHead} - The Table Head, Body and Foot
 * @slot {Element | string} [loading] - Shown at the end while it's `busy`, such as a spinner or “Loading…”. It's hidden from the accessibility tree, where `aria-busy` says it's loading.
 *
 * @csspart loading - Around the `loading` slot, at the end while it's `busy`
 * @csspart scroller - What scrolls while the Table's virtual, filling it. It isn't laid out at all otherwise.
 * @csspart table - Its Head, Body and Foot, laid out as a table while the Table's virtual. The Table itself is laid out as one otherwise, and this isn't laid out at all.
 *
 * @cssstate busy - While it's `busy`, loading more.
 *
 * @fires {Event} change - When the user checks or unchecks a row's check box, or the head row's. Setting a row's `selected` from code doesn't dispatch it.
 * @fires {Event} loadmore - When the end of it nears the user's view, while it isn't `busy`, for loading more. Set `busy` while you load, and add nothing when there's nothing more.
 *
 * @readonly
 * @prop {TableColumnHeader[]} columnHeaders - Its Column Headers, in order.
 *
 * @prop {MovedAnnouncement} movedLabel - What screenreaders are told when a body row is moved, from the text of its row header, or its first Cell when it has no row header, and where it is in its Table Body, from 1. "Paint moved to position 2 of 3" and so on in English when unset.
 * @prop {(row: string) => string} reorderRowLabel - Names each body row's handle, from the text of its row header, or its first Cell when it has no row header. "Reorder" and the text in English when unset.
 * @prop {(row: string) => string} selectRowLabel - Names each body row's check box, from the text of its row header, or its first Cell when it has no row header. "Select" and the text in English when unset.
 *
 * @readonly
 * @prop {TableRow | null} selectedRow - The first selected body row, or `null`.
 *
 * @readonly
 * @prop {TableRow[]} selectedRows - Every selected body row, in order.
 */
export default class Table extends LitElement {
  @property({ reflect: true, type: Boolean })
  busy = false;

  /**
   * Describes each handle to screenreaders while it's `reorderable`, with the
   * keys that move a row. "To move the row…" in English when unset.
   */
  @property({ attribute: 'instructions-label', reflect: true })
  instructionsLabel?: string;

  /**
   * What screenreaders are told when a body row is moved, from the text of
   * its row header, or its first Cell when it has no row header, and where it
   * is in its Table Body, from 1. "Paint moved to position 2 of 3" and so on
   * in English when unset.
   */
  @property({ attribute: false })
  movedLabel: MovedAnnouncement = (...arguments_) =>
    this.#reorderStrings.value.reorderMoved(...arguments_);

  /**
   * Whether more than one row can be selected, with a check box in the head
   * row that selects every row. Rows are selectable when it's set, without
   * `selectable`.
   */
  @property({ reflect: true, type: Boolean })
  multiple = false;

  /**
   * Names the column of handles while it's `reorderable`. "Reorder" in
   * English when unset.
   */
  @property({ attribute: 'reorder-label', reflect: true })
  reorderLabel?: string;

  /**
   * Lets the user move body rows, by dragging a handle at the start of each
   * or with the keyboard.
   */
  @property({ reflect: true, type: Boolean })
  reorderable = false;

  /**
   * Names each body row's handle, from the text of its row header, or its
   * first Cell when it has no row header. "Reorder" and the text in English
   * when unset.
   */
  @property({ attribute: false })
  reorderRowLabel: (row: string) => string = (row) =>
    this.#strings.value.tableReorderRow(row);

  /**
   * Names the head row's check box when `multiple`. "Select all" in English
   * when unset.
   */
  @property({ attribute: 'select-all-label', reflect: true })
  selectAllLabel?: string;

  /**
   * Whether a row can be selected, with a check box at its start.
   */
  @property({ reflect: true, type: Boolean })
  selectable = false;

  /**
   * Names the column of check boxes when the Table is `selectable` but not
   * `multiple`, and so has no select-all check box. "Selection" in English
   * when unset.
   */
  @property({ attribute: 'selection-label', reflect: true })
  selectionLabel?: string;

  /**
   * Names each body row's check box, from the text of its row header, or its
   * first Cell when it has no row header. "Select" and the text in English
   * when unset.
   */
  @property({ attribute: false })
  selectRowLabel: (row: string) => string = (row) =>
    this.#strings.value.tableSelectRow(row);

  /**
   * Names the toggle button that expands and collapses a row with children.
   * "Expand" in English when unset. The button's `aria-expanded` says whether
   * it is.
   */
  @property({ attribute: 'toggle-label', reflect: true })
  toggleLabel?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * Lays out only the body rows in or near view, for a Table with thousands.
   * The Table scrolls, so give it a block size. Rows are taken to be the same
   * height as each other.
   */
  @property({ reflect: true, type: Boolean })
  virtual = false;

  /**
   * @internal What its Cells are: "cell" in a Table, and "gridcell" in a Data
   * Grid. Not public API.
   */
  protected readonly privateCellRole: 'cell' | 'gridcell' = 'cell';

  // Its own, rather than every one inside it, so the Column Headers of a
  // Table in one of its Cells are that Table's.
  get columnHeaders(): TableColumnHeader[] {
    return [...this.querySelectorAll('*')].filter(
      (element): element is TableColumnHeader =>
        element instanceof TableColumnHeader && this.#isOwn(element),
    );
  }

  get selectedRow(): TableRow | null {
    return this.selectedRows.at(0) ?? null;
  }

  get selectedRows(): TableRow[] {
    return this.#bodyRows.filter(({ selected }) => selected);
  }

  override connectedCallback() {
    super.connectedCallback();

    // Rows come and go, and move between the Head, Body and Foot.
    this.#observer.observe(this, { childList: true, subtree: true });

    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    this.setAttribute('role', 'table');

    // Moved along with its rows, each of which left the tree they make, and
    // its place in view, as it went.
    if (this.hasUpdated) {
      this.requestUpdate();
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer.disconnect();
  }

  /**
   * @internal Whether this update looks through its rows, as it does unless
   * all that's changed is which of them are selected. Not public API.
   */
  protected get privateAreRowsStale(): boolean {
    return this.#areRowsStale;
  }

  /**
   * @internal The row a `virtual` Table keeps in the accessibility tree
   * when it's scrolled away from: the one focus is in, which a Data Grid
   * makes its row with the Tab stop. Not public API.
   */
  protected privateActiveRow(): TableRow | null {
    return this.#focusedRow ?? null;
  }

  /**
   * @internal Whether its body rows make a tree, which they do once any has
   * a `level` above 1 or is `expandable`. Not public API.
   */
  protected get privateIsTree(): boolean {
    return this.#isTree;
  }

  /**
   * @internal Its own rows as of its last update, in the order they're laid
   * out: head rows, then body rows, then foot rows. Not public API.
   */
  protected get privateRows(): TableRow[] {
    return this.#rowsCache;
  }

  /**
   * @internal Called once a `virtual` Table has rendered or unrendered rows
   * as they're scrolled to and from. Not public API.
   */
  protected privateOnRenderingChange() {
    // A Data Grid updates the Cells of rows that have been rendered.
  }

  /**
   * @internal What scrolls while it's `virtual`. Not public API.
   */
  protected get privateScroller(): HTMLElement | undefined {
    return this.#scrollerElementRef.value;
  }

  /**
   * @internal Scrolls a body row into view, rendering it first when the
   * Table's `virtual` and it isn't. Not public API.
   */
  protected privateScrollIntoView(row: TableRow) {
    this.#virtualizer.scrollIntoView(row);
  }

  override render() {
    return html`<div part="scroller" ${ref(this.#scrollerElementRef)}>
      <!--
        What scrolls while the Table's virtual, filling it. It isn't laid out
        at all otherwise.
      -->
      <div part="table">
        <!--
          Its Head, Body and Foot, laid out as a table while the Table's
          virtual. The Table itself is laid out as one otherwise, and this
          isn't laid out at all.
        -->
        <slot>
          <!--
            The Table Head, Body and Foot
            @type {TableBody | TableFoot | TableHead}
          -->
        </slot>

        ${this.#loadMore.render(
          when(
            this.busy,
            () =>
              html`<div part="loading">
                <slot name="loading">
                  <!-- @type {Element | string} -->
                </slot>
              </div>`,
          ),
        )}
      </div>
    </div>`;
  }

  // Any update may be because of the rows, other than the one
  // `#onSelectedChange` asks for.
  override requestUpdate(
    ...parameters: Parameters<LitElement['requestUpdate']>
  ) {
    // Its private fields aren't set until it's constructed.
    if (this.hasUpdated) {
      this.#areRowsStale = true;
    }

    super.requestUpdate(...parameters);
  }

  override updated(changes: PropertyValues<this>) {
    // Which rows are selected only shows on the rows themselves, which have
    // updated on their own, and on the select-all check box.
    if (!this.#areRowsStale) {
      this.#updateSelectAll();

      return;
    }

    this.#waitForDefinitions();

    // Left alone until it's first busy, so an `aria-busy` of your own stays.
    if (this.busy) {
      this.setAttribute('aria-busy', 'true');
      this.#internals.states.add('busy');
    } else if (changes.get('busy')) {
      this.removeAttribute('aria-busy');
      this.#internals.states.delete('busy');
    }

    // Down to one when it stops being `multiple`: the last selected, the one a
    // native `<select>` keeps.
    if (changes.get('multiple') === true && !this.multiple && this.selectable) {
      const last = this.selectedRows.at(-1);

      if (last) {
        this.#selectOnly(last);
      }
    }

    // Not before now, since `#selectOnly()` can only use the rows found by the
    // last update when none have come or gone since.
    this.#areRowsStale = false;
    this.#updateRows();

    // Last, so it measures what's been rendered.
    this.#virtualizer.update();
  }

  // A `virtual` Table lays nothing out until its Head, Body, Foot and rows
  // are defined. Each defined row and Cell gets a shadow root, and Chromium
  // takes as long as all of them squared to give thousands of them one while
  // they're laid out, which is how they are before `virtual` can leave them
  // out. 10,000 rows took 10 to 25 seconds. Left out of layout, they take
  // well under one.
  override willUpdate() {
    if (!this.#areRowsStale) {
      return;
    }

    this.#isPending = this.virtual && this.#undefinedParts.length > 0;

    if (this.#isPending) {
      this.#internals.states.add('private-pending');
    } else {
      this.#internals.states.delete('private-pending');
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

    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('focusout', this.#onFocusOut);
    this.addEventListener('keydown', this.#onKeydown);
    this.addEventListener('private-connected', this.#onRowChange);
    this.addEventListener('private-disabled-change', this.#onRowChange);
    this.addEventListener('private-select', this.#onSelect);
    this.addEventListener('private-select-all', this.#onSelectAll);
    this.addEventListener('private-selected-change', this.#onSelectedChange);
    this.addEventListener('private-sort', this.#onSort);
    this.addEventListener('private-tree-change', this.#onRowChange);
  }

  // The body row the user last selected, where Shift with a click selects
  // from.
  #anchor?: TableRow;

  // Whether the next update looks through the rows, which takes a while when
  // there are thousands.
  #areRowsStale = true;

  // Its own body rows, as of its last update, which a `virtual` Table looks
  // at each time it's scrolled.
  #bodyRowsCache: TableRow[] = [];

  // Its first head row, as of its last update, which has the select-all check
  // box.
  #firstHeadRow?: TableRow;

  // The body row focus is in, which a `virtual` Table keeps in the
  // accessibility tree, and focused, when it's scrolled away from.
  #focusedRow?: TableRow;

  #internals = this.attachInternals();

  // Whether a `virtual` Table is waiting for the definitions of its Head,
  // Body, Foot or rows, during which none of them is laid out.
  #isPending = false;

  // What `privateIsTree` gives.
  #isTree = false;

  #loadMore = new LoadMoreController(this, {
    canLoad: () => !this.busy,
    itemTexts: () => this.#rows.map(({ textContent }) => textContent),
    // Below the rows, the full width of the Table, as a `<caption>` at the
    // bottom would be.
    endStyles: { 'caption-side': 'bottom', display: 'table-caption' },
    onLoadMore: () => {
      this.dispatchEvent(
        new Event('loadmore', { bubbles: true, composed: true }),
      );
    },
  });

  #observer = new MutationObserver(() => {
    this.requestUpdate();
  });

  #reorder = new ReorderController<TableRow>(this, {
    // Its nested rows go with it: those right after it with a deeper level.
    descendantsOf: (row) => {
      const level = row.privateTree?.level;

      if (level === undefined) {
        return [];
      }

      // Walked from the row, rather than looked up among thousands.
      const descendants: TableRow[] = [];
      let next = row.nextElementSibling;

      while (
        next instanceof TableRow &&
        (next.privateTree?.level ?? 1) > level
      ) {
        descendants.push(next);
        next = next.nextElementSibling;
      }

      return descendants;
    },
    // By its handle, which is disabled on a disabled row.
    dragItemOf: (event) => {
      const path = event.composedPath();

      return this.#bodyRowsCache.find((row) => {
        const handle = row.privateHandle;

        return !row.disabled && handle && path.includes(handle);
      });
    },
    focus: (row) => {
      row.privateHandle?.focus({ preventScroll: true });
    },
    isEnabled: () => this.reorderable,
    labelOf: (row) => row.privateText,
    movedLabel: () => this.movedLabel,
    scrollIntoView: (row) => {
      this.privateScrollIntoView(row);
    },
    // The rows in its Table Body in the same row as it, or in none, so a row
    // stays at its level and never lands among a collapsed row's.
    siblingsOf: (row) => {
      const parent = row.privateTree?.parent;

      return [...(row.parentElement?.children ?? [])].filter(
        (each): each is TableRow =>
          each instanceof TableRow && each.privateTree?.parent === parent,
      );
    },
  });

  #reorderStrings = new StringsController(this, reorderStrings);

  // What `privateRows` gives.
  #rowsCache: TableRow[] = [];

  #scrollerElementRef = createRef<HTMLDivElement>();

  // Its own body rows that are shown, rather than in a collapsed row, as of
  // its last update.
  #shownBodyRowsCache: TableRow[] = [];

  #strings = new StringsController(this, tableStrings);

  #virtualizer = new Virtualizer<TableRow>(this, {
    activeRow: () => this.privateActiveRow(),
    isEnabled: () => this.virtual,
    onRenderingChange: () => {
      this.privateOnRenderingChange();
    },
    rows: () => this.#bodyRowsCache,
    scroller: () => this.#scrollerElementRef.value,
    shownRows: () => this.#shownBodyRowsCache,
    spacers: () => {
      const bodies = [
        ...new Set(this.#bodyRowsCache.map((row) => row.parentElement)),
      ] as TableBody[];

      return [
        bodies.at(0)?.privateSpacers[0],
        bodies.at(-1)?.privateSpacers[1],
      ];
    },
  });

  // Its own body rows, in order.
  get #bodyRows() {
    return this.#rows.filter((row) => row.parentElement instanceof TableBody);
  }

  get #isSelectable() {
    return this.selectable || this.multiple;
  }

  // Counted from the rows as of its last update.
  get #selectAll(): TableRowSelection {
    let enabledCount = 0;
    let selectedCount = 0;

    for (const { disabled, selected } of this.#bodyRowsCache) {
      if (!disabled) {
        enabledCount++;
        selectedCount += selected ? 1 : 0;
      }
    }

    return {
      kind: 'select-all',
      checked: selectedCount > 0 && selectedCount === enabledCount,
      disabled: enabledCount === 0,
      indeterminate: selectedCount > 0 && selectedCount < enabledCount,
      label: this.selectAllLabel ?? this.#strings.value.tableSelectAll,
    };
  }

  // Its own rows, rather than those of a Table in one of its Cells.
  get #rows() {
    return [...this.querySelectorAll('*')].filter(
      (element): element is TableRow =>
        element instanceof TableRow && this.#isOwn(element),
    );
  }

  // Its Head, Body and Foot and their rows that aren't defined yet, when they
  // were in the page before their definitions loaded, as they are when a
  // page's script is a module. Not what's in the `loading` slot, which is
  // the page's.
  get #undefinedParts() {
    return this.querySelectorAll(
      ':scope > :not(:defined, [slot]), :scope > :not([slot]) > :not(:defined)',
    );
  }

  #onFocusIn = (event: FocusEvent) => {
    const rows = new Set(this.#bodyRowsCache);

    this.#focusedRow = event
      .composedPath()
      .find((target): target is TableRow => rows.has(target as TableRow));
  };

  // Focus that moves within the row stays in it.
  #onFocusOut = (event: FocusEvent) => {
    const { relatedTarget } = event;

    if (!(relatedTarget instanceof Node && this.contains(relatedTarget))) {
      this.#focusedRow = undefined;
    }
  };

  // The keys that move the body row focus is in, other than from a control
  // that edits text, which keeps its arrow keys.
  #onKeydown = (event: KeyboardEvent) => {
    if (event.defaultPrevented) {
      return;
    }

    const path = event.composedPath();
    const [origin] = path;

    if (origin instanceof Element && origin.matches(editingSelector)) {
      return;
    }

    const row = this.#bodyRowsCache.find(
      (each) => !each.disabled && path.includes(each),
    );

    this.#reorder.keydown(event, row);
  };

  #onRowChange = () => {
    this.requestUpdate();
  };

  // A body row's check box was checked or unchecked by the user.
  #onSelect = (event: Event) => {
    const row = event.target as TableRow;

    if (!this.#isOwn(row)) {
      return;
    }

    const { checked, shiftKey } = (
      event as CustomEvent<{ checked: boolean; shiftKey: boolean }>
    ).detail;

    if (checked && this.multiple && shiftKey && this.#anchor) {
      this.#selectRange(this.#anchor, row);
    } else if (checked && !this.multiple) {
      this.#selectOnly(row);
    } else {
      row.selected = checked;
    }

    if (checked) {
      this.#anchor = row;
    }

    this.#dispatchChange();
  };

  // Every enabled row, or none when they all are.
  #onSelectAll = (event: Event) => {
    if (!this.#isOwn(event.target as TableRow)) {
      return;
    }

    const enabled = this.#bodyRows.filter(({ disabled }) => !disabled);
    const isAllSelected = enabled.every(({ selected }) => selected);

    for (const row of enabled) {
      row.selected = !isAllSelected;
    }

    this.#dispatchChange();
  };

  #onSelectedChange = (event: Event) => {
    const row = event.target as TableRow;

    if (
      !this.multiple &&
      row.selected &&
      row.parentElement instanceof TableBody &&
      this.#isOwn(row)
    ) {
      this.#selectOnly(row);
    }

    // So the select-all check box follows. Not its own `requestUpdate()`,
    // which would have every row looked through.
    super.requestUpdate();
  };

  // Only one column is sorted at a time.
  #onSort = (event: Event) => {
    const sorted = event.target as TableColumnHeader;

    if (!this.#isOwn(sorted)) {
      return;
    }

    for (const columnHeader of this.columnHeaders) {
      if (columnHeader !== sorted) {
        columnHeader.sort = 'none';
      }
    }
  };

  #dispatchChange() {
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  #isOwn(element: Element) {
    let ancestor = element.parentElement;

    while (ancestor && !(ancestor instanceof Table)) {
      ancestor = ancestor.parentElement;
    }

    return ancestor === this;
  }

  // What goes first in a row while it's `reorderable`: a handle in each body
  // row, a named header in each head row, and empty Cells elsewhere.
  #reorderOf(
    row: TableRow,
    bodyRows: Set<TableRow>,
    strings: typeof tableStrings,
  ): TableRowReorder | undefined {
    if (!this.reorderable) {
      return undefined;
    }

    if (bodyRows.has(row)) {
      return {
        kind: 'row',
        instructions:
          this.instructionsLabel ?? strings.tableReorderInstructions,
        label: this.reorderRowLabel,
        role: this.privateCellRole,
      };
    }

    if (row.parentElement instanceof TableHead) {
      return {
        kind: 'header',
        label: this.reorderLabel ?? strings.tableReorder,
      };
    }

    return { kind: 'cell', role: this.privateCellRole };
  }

  #selectOnly(selected: TableRow) {
    selected.selected = true;

    // Rows that have come or gone since the last update aren't among those it
    // found.
    if (this.#observer.takeRecords().length > 0) {
      this.requestUpdate();
    }

    const rows =
      this.#areRowsStale || !this.isConnected
        ? this.#bodyRows
        : this.#bodyRowsCache;

    for (const row of rows) {
      if (row !== selected) {
        row.selected = false;
      }
    }
  }

  // Every enabled body row from one to the other, both included, adding to
  // what's selected. Only `to` when `from` is no longer one of them.
  #selectRange(from: TableRow, to: TableRow) {
    const enabled = this.#bodyRows.filter(({ disabled }) => !disabled);
    const end = enabled.indexOf(to);
    const start = enabled.includes(from) ? enabled.indexOf(from) : end;

    for (const row of enabled.slice(
      Math.min(start, end),
      Math.max(start, end) + 1,
    )) {
      row.selected = true;
    }
  }

  // While it's `virtual`, rows that aren't rendered aren't in the
  // accessibility tree either, so each row says where it is, and the Table how
  // many there are. And its first and last bodies lay out the spacers.
  #updatePositions(rows: TableRow[], bodyRows: Set<TableRow>) {
    const bodies = new Set(
      [...bodyRows].map((row) => row.parentElement as TableBody),
    );

    const first = [...bodies].at(0);
    const last = [...bodies].at(-1);

    for (const body of bodies) {
      body.privateSetVirtual(
        this.virtual && body === first,
        this.virtual && body === last,
      );
    }

    // A head row is first and a foot row last, wherever they are in the
    // markup, as they're laid out.
    const order = (row: TableRow) => {
      if (row.parentElement instanceof TableHead) {
        return 0;
      }

      return row.parentElement instanceof TableFoot ? 2 : 1;
    };

    const ordered = rows.toSorted((a, b) => order(a) - order(b));

    this.#rowsCache = ordered;

    // Rows in a collapsed row aren't counted, as they aren't shown.
    let shownCount = 0;

    for (const row of ordered) {
      const isHidden = row.privateTree?.isHidden === true;

      if (!isHidden) {
        shownCount++;
      }

      setAttribute(
        row,
        'aria-rowindex',
        this.virtual && !isHidden ? shownCount : null,
      );
    }

    setAttribute(this, 'aria-rowcount', this.virtual ? shownCount : null);
  }

  // What goes before each row's Cells: a check box in each body row, the
  // select-all check box or a named header in the first head row, and empty
  // Cells elsewhere, so the columns line up.
  #updateRows() {
    const rows = this.#rows;

    // A Set, since a Table can have thousands of rows.
    const bodyRows = new Set(
      rows.filter((row) => row.parentElement instanceof TableBody),
    );

    this.#bodyRowsCache = [...bodyRows];
    this.#updateTree(this.#bodyRowsCache);

    this.#shownBodyRowsCache = this.#bodyRowsCache.filter(
      (row) => !row.privateTree?.isHidden,
    );

    this.#updatePositions(rows, bodyRows);

    const strings = this.#strings.value;

    const firstHeadRow = rows.find(
      (row) => row.parentElement instanceof TableHead,
    );

    this.#firstHeadRow = firstHeadRow;

    for (const row of rows) {
      row.selectable = this.#isSelectable && bodyRows.has(row);

      let selection: TableRowSelection | undefined;

      for (const child of row.children) {
        if (child instanceof TableCell) {
          child.privateSetRole(this.privateCellRole);
        }
      }

      if (!this.#isSelectable) {
        selection = undefined;
      } else if (bodyRows.has(row)) {
        selection = {
          kind: 'row',
          label: this.selectRowLabel,
          role: this.privateCellRole,
        };
      } else if (row === firstHeadRow && this.multiple) {
        selection = this.#selectAll;
      } else if (row.parentElement instanceof TableHead) {
        selection = {
          kind: 'header',
          label: this.selectionLabel ?? strings.tableSelection,
        };
      } else {
        selection = { kind: 'cell', role: this.privateCellRole };
      }

      row.privateSetSelection(selection);
      row.privateSetReorder(this.#reorderOf(row, bodyRows, strings));
    }
  }

  #updateSelectAll() {
    if (this.multiple) {
      this.#firstHeadRow?.privateSetSelection(this.#selectAll);
    }
  }

  // Where each body row is in the tree they make, from their levels, and the
  // toggle button in each one's row header, or first Cell. A row's level is
  // at most one more than the row before it's, so a child can't skip one.
  // Each Body starts a tree of its own.
  #updateTree(bodyRows: TableRow[]) {
    const wasTree = this.#isTree;

    this.#isTree = bodyRows.some(
      ({ expandable, level }) => expandable || level > 1,
    );

    // Spares looking through the Cells of thousands of rows that have never
    // made a tree.
    if (!this.#isTree && !wasTree) {
      return;
    }

    const trees = new Map<TableRow, TableRowTree>();
    const siblings = new Map<TableRow | TableBody, TableRowTree[]>();

    // The rows the current one may be in, one for each level above it.
    let ancestors: TableRow[] = [];
    let body: Element | null = null;

    for (const row of this.#isTree ? bodyRows : []) {
      if (row.parentElement !== body) {
        body = row.parentElement;
        ancestors = [];
      }

      const depth = Math.max(1, Math.min(row.level, ancestors.length + 1));

      ancestors = ancestors.slice(0, depth - 1);

      const parentRow = ancestors.at(-1);
      const parentTree = parentRow && trees.get(parentRow);

      if (parentTree) {
        parentTree.isParent = true;
      }

      const key = parentRow ?? (body as TableBody);
      const set = siblings.get(key) ?? [];

      const tree: TableRowTree = {
        isTreegrid: this.privateCellRole === 'gridcell',
        isHidden:
          parentRow !== undefined &&
          (!parentRow.expanded || parentTree?.isHidden === true),
        isParent: row.expandable,
        level: depth,
        parent: parentRow,
        position: set.length + 1,
        size: 0,
      };

      set.push(tree);
      siblings.set(key, set);
      trees.set(row, tree);
      ancestors.push(row);
    }

    for (const set of siblings.values()) {
      for (const tree of set) {
        tree.size = set.length;
      }
    }

    const label = this.toggleLabel ?? this.#strings.value.tableToggleRow;

    for (const row of bodyRows) {
      const tree = trees.get(row);

      row.privateSetTree(tree);

      const cells = [...row.children].filter(
        (child): child is TableCell => child instanceof TableCell,
      );

      const toggled = cells.find(({ rowHeader }) => rowHeader) ?? cells.at(0);

      for (const cell of cells) {
        cell.privateSetToggle(
          tree && cell === toggled
            ? {
                busy: row.busy,
                expanded: row.expanded,
                isFocusable: this.privateCellRole === 'cell',
                isParent: tree.isParent,
                label,
                level: tree.level,
              }
            : undefined,
        );
      }
    }
  }

  // Updated as each definition it's waiting for loads. Each is waited on in
  // its own registry, which is a scoped one when it's in a shadow root that
  // has one.
  #waitForDefinitions() {
    if (!this.#isPending) {
      return;
    }

    const waits = new Map<CustomElementRegistry, Set<string>>();

    for (const element of this.#undefinedParts) {
      // Browsers without scoped registries, which Chromium's coverage can't
      // reach, only have the global one.
      const registry =
        /* v8 ignore next */
        element.customElementRegistry ?? globalThis.customElements;

      waits.set(
        registry,
        (waits.get(registry) ?? new Set()).add(element.localName),
      );
    }

    for (const [registry, tags] of waits) {
      for (const tag of tags) {
        void registry.whenDefined(tag).then(() => {
          this.requestUpdate();
        });
      }
    }
  }
}
