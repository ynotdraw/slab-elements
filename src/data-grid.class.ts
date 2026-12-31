import type { PropertyValues } from 'lit';
import Table from './table.class.js';
import TableCell from './table.cell.class.js';
import TableColumnHeader from './table.column-header.class.js';
import TableFoot from './table.foot.class.js';
import TableHead from './table.head.class.js';
import TableRow from './table.row.class.js';
import announce from './library/announce.js';
import focusableElements, {
  movesOwnFocus,
} from './library/focusable-elements.js';
import isWebKit from './library/is-webkit.js';
import { activeItemStrings, stringsFor } from './library/strings.js';

// Controls whose arrow keys, Home and End move a caret or change a value, so
// they're theirs.
const editingSelector =
  'input:not([type="button"], [type="checkbox"], [type="color"], [type="file"], [type="image"], [type="radio"], [type="reset"], [type="submit"]), select, textarea, [contenteditable]:not([contenteditable="false"])';

// The item at `index`, or at the nearer end when it's past one.
function clamped<T>(list: T[], index: number): T {
  return list[Math.max(0, Math.min(index, list.length - 1))] as T;
}

// Only when it changes, so as not to churn attributes.
function setTabIndex(element: HTMLElement, tabIndex: number) {
  // A Tab stop of its own, in it, is the one Tab reaches.
  if (tabIndex === 0 && movesOwnFocus(element)) {
    element.removeAttribute('tabindex');
  } else if (element.getAttribute('tabindex') !== String(tabIndex)) {
    element.tabIndex = tabIndex;
  }
}

interface Position {
  cell: HTMLElement;
  cells: HTMLElement[];
  row: TableRow;
  stops: HTMLElement[];
}

/**
 * A Data Grid with no visual styles: a Table that's an APG grid, a
 * `[role=grid]` of rows and cells moved through with the arrow keys, whose
 * cells can hold controls such as buttons, links, check boxes and text fields.
 *
 * It's built from Table's own parts, a Table Head, Body and Foot of Table
 * Rows holding Column Headers and Cells, and does everything a Table does:
 * Column Headers that sort, and rows selected with check boxes when it's
 * `selectable` or `multiple`. Its Cells are `[role=gridcell]`.
 *
 * Tab reaches it once, on the cell focus was last in, or else the first cell
 * of the first row, and Tab again leaves it. The arrow keys move between
 * cells, Home and End to the first and last in the row, Control or Command
 * with Home and End to the first cell of the first row and the last of the
 * last, and Page Up and Page Down by as many rows as fit in the window. Left
 * and Right swap in a right-to-left Data Grid.
 *
 * A cell whose only control doesn't edit text, such as a sortable Column
 * Header's button or a row's check box, takes focus on that control. Any
 * other cell with controls takes focus itself. Enter or F2 then moves focus to
 * its first control, Left and Right move between the cell and its controls,
 * and Escape or F2 moves back to the cell. A control that edits text, such as
 * a text `<input>`, keeps its arrow keys, Home and End, and so does one that
 * handles a key itself and cancels it. Every control in a cell is taken out of
 * the page's Tab order, with `tabindex="-1"`, so Tab leaves the Data Grid
 * rather than stopping at each.
 *
 * In a selectable Data Grid, Shift with Space on a body row's cell selects or
 * unselects the row, and Control or Command with A selects every enabled row,
 * or none when they all are, when it's `multiple`. Each dispatches "change",
 * as a click on a check box does.
 *
 * With `reorderable`, as in a Table, each row starts with a handle that drags
 * it, and Control or Command with Shift and Up or Down moves the row focus is
 * in. The handle's cell takes focus on the handle.
 *
 * Name it with `aria-labelledby`, pointing at a heading or caption near it, or
 * with `aria-label`.
 *
 * With `virtual`, as in a Table, only the body rows in or near view are laid
 * out. The keys move to any row, rendering it first, and the row with the Tab
 * stop stays in the accessibility tree once it's scrolled away from.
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
export default class DataGrid extends Table {
  protected override readonly privateCellRole = 'gridcell';

  override connectedCallback() {
    super.connectedCallback();

    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    this.setAttribute('role', 'grid');

    // What can take focus in a cell changes with these, which aren't changes
    // to a child list.
    this.#observer.observe(this, {
      attributeFilter: ['disabled', 'hidden', 'href', 'resizable', 'sortable'],
      attributes: true,
      subtree: true,
    });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer.disconnect();
  }

  override focus(options?: FocusOptions) {
    this.#tabbable?.focus(options);
  }

  // The row with the Tab stop, so Tab still reaches the Data Grid once the
  // row's scrolled out of view.
  protected override privateActiveRow(): TableRow | null {
    const stop = this.#tabStop;

    return (stop && this.#positionOf(stop)?.row) ?? null;
  }

  // Rows a `virtual` Data Grid has just rendered have had their Cells left
  // as they were.
  protected override privateOnRenderingChange() {
    this.#updateTabStops();
  }

  override updated(changes: PropertyValues<this>) {
    const areRowsStale = this.privateAreRowsStale;

    super.updated(changes);

    if (!areRowsStale) {
      return;
    }

    // A treegrid once its rows nest, as the APG's is.
    this.setAttribute('role', this.privateIsTree ? 'treegrid' : 'grid');

    if (this.multiple) {
      this.setAttribute('aria-multiselectable', 'true');
    } else {
      this.removeAttribute('aria-multiselectable');
    }

    // Each row and Column Header renders its check box or button after this,
    // and each row's row header its toggle button.
    void Promise.all(
      this.#rows.flatMap((row) => [
        row.updateComplete,
        ...[...row.children]
          .filter(
            (child) =>
              child instanceof TableColumnHeader ||
              (child instanceof TableCell && row.privateTree),
          )
          .map((child) => (child as TableCell).updateComplete),
      ]),
    ).then(() => {
      this.#updateTabStops();
    });
  }

  constructor() {
    super();

    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('keydown', this.#onKeydown);
  }

  // The cell, or control in a cell, focus was last in, which Tab comes back
  // to.
  #active?: HTMLElement;

  #observer = new MutationObserver(() => {
    this.requestUpdate();
  });

  // The one cell or control in the page's Tab order.
  #tabStop?: HTMLElement;

  // Where Tab lands: the cell or control focus was last in, or else the first
  // cell of the first row.
  get #tabbable(): HTMLElement | undefined {
    let position = this.#active && this.#positionOf(this.#active);

    // In a row that's been collapsed away, it's the shown row it's in.
    // A hidden row always has a parent, which is a tree row with a toggle
    // cell.
    if (position?.row.privateTree?.isHidden) {
      let row: TableRow | undefined = position.row;

      while (row?.privateTree?.isHidden) {
        row = row.privateTree.parent;
      }

      const cell = row && this.#treeCellOf(row);

      position = cell && this.#positionOf(cell);
    }

    if (position && this.#active && position.stops.includes(this.#active)) {
      return this.#active;
    }

    if (position) {
      return position.stops.at(0);
    }

    const cell = this.#shownRows.flatMap((row) => this.#cellsOf(row)).at(0);

    return cell && this.#stopsOf(cell).at(0);
  }

  // Its own rows, rather than those of a Table in one of its Cells, in the
  // order they're shown: the Head's, the Body's and then the Foot's, wherever
  // they are in the markup.
  get #rows(): TableRow[] {
    const rows = [...this.querySelectorAll('*')].filter(
      (element): element is TableRow =>
        element instanceof TableRow && this.#isOwn(element),
    );

    const order = (row: TableRow) => {
      if (row.parentElement instanceof TableHead) {
        return 0;
      }

      return row.parentElement instanceof TableFoot ? 2 : 1;
    };

    return rows.toSorted((a, b) => order(a) - order(b));
  }

  // Its rows that aren't in a collapsed row.
  get #shownRows(): TableRow[] {
    return this.#rows.filter((row) => !row.privateTree?.isHidden);
  }

  #onFocusIn = (event: FocusEvent) => {
    const [origin] = event.composedPath();

    // Firefox makes what scrolls a Tab stop of its own, while it's `virtual`,
    // before every cell. Tab moves on to the cell that's the Data Grid's.
    // Chromium doesn't, so its coverage can't reach this.
    /* v8 ignore next 5 */
    if (origin === this.privateScroller) {
      this.focus();

      return;
    }

    const position = origin instanceof HTMLElement && this.#positionOf(origin);

    if (!position) {
      return;
    }

    const [first] = position.stops;

    // A click on a row's toggle button, which isn't one of the cell's stops,
    // focuses the cell, whose arrow keys expand and collapse the row.
    if (
      position.cell instanceof TableCell &&
      origin === position.cell.privateToggle
    ) {
      this.#focus(position.cell);

      return;
    }

    // A click on a cell whose only stop is its control, such as a row's check
    // box, focuses the control.
    if (origin === position.cell && first && first !== position.cell) {
      this.#focus(first);

      return;
    }

    const stop = position.stops.findLast((each) =>
      this.#composedContains(each, origin),
    );

    if (stop) {
      this.#setTabStop(stop);
    }
  };

  #onKeydown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.altKey) {
      return;
    }

    // Shift with Tab leaves the Data Grid, rather than stopping at what
    // scrolls, which Firefox makes a Tab stop. It's out of the Tab order only
    // until focus has moved, so it isn't in the accessibility tree otherwise.
    if (event.key === 'Tab' && event.shiftKey) {
      const scroller = this.privateScroller;

      scroller?.setAttribute('tabindex', '-1');

      setTimeout(() => {
        scroller?.removeAttribute('tabindex');
      });

      return;
    }

    // The element inside a custom element's shadow root, such as a Text
    // Field's `<input>`, rather than the custom element.
    const [origin] = event.composedPath();
    const position = origin instanceof HTMLElement && this.#positionOf(origin);

    if (!position) {
      return;
    }

    const { cell, stops } = position;
    const isOnCell = origin === cell;
    const isInCell = !isOnCell && stops.at(0) === cell;
    const isEditingText = !isOnCell && origin.matches(editingSelector);
    const isControl = event.ctrlKey || event.metaKey;

    // Escape and F2 leave a control, even one that edits text, for its cell,
    // the APG grid's way out of a control that keeps the arrow keys.
    if ((event.key === 'Escape' || event.key === 'F2') && isInCell) {
      event.preventDefault(); // So a Dialog it's in stays open
      this.#focus(cell);

      return;
    }

    if (isEditingText) {
      return;
    }

    // Enter and F2 go into a cell's first control.
    if ((event.key === 'Enter' || event.key === 'F2') && isOnCell) {
      const control = stops.at(1);

      if (control) {
        event.preventDefault(); // Prevent form submission
        this.#focus(control);
      }

      return;
    }

    if (this.#selectWithShortcut(event, position, isOnCell)) {
      return;
    }

    if (isOnCell && !isControl && !event.shiftKey) {
      const target = this.#expandOrCollapse(event, position);

      if (target) {
        event.preventDefault(); // Prevent page scroll

        if (target instanceof HTMLElement) {
          this.#focus(target);
        }

        return;
      }
    }

    const next = this.#next(event, position, origin, isInCell);

    // Modifiers are left alone, other than Control or Command with Home and
    // End, so the browser's and the operating system's shortcuts still work.
    const isMove =
      next !== undefined &&
      (!isControl || event.key === 'Home' || event.key === 'End') &&
      !event.shiftKey;

    if (isMove) {
      event.preventDefault(); // Prevent page scroll
      this.#focus(next);
    }
  };

  // The cells of a row, in order: the handle's, while it's reorderable, the
  // check box's, while it's selectable, and then its Column Headers or Cells.
  #cellsOf(row: TableRow): HTMLElement[] {
    const cells = [...row.children].filter(
      (child): child is HTMLElement =>
        child instanceof TableCell || child instanceof TableColumnHeader,
    );

    const handleCell = row.privateHandleCell;
    const selectionCell = row.privateSelectionCell;

    return [handleCell, selectionCell, ...cells].filter(
      (cell): cell is HTMLElement => cell !== undefined,
    );
  }

  #composedContains(ancestor: Element, element: Element) {
    let current: Element | null = element;

    while (current) {
      if (current === ancestor) {
        return true;
      }

      current = this.#composedParentOf(current);
    }

    return false;
  }

  #composedParentOf(element: Element): Element | null {
    const root = element.getRootNode();

    return (
      element.parentElement ??
      (root instanceof ShadowRoot && root.host !== this ? root.host : null)
    );
  }

  // Every element in a cell that can take focus, other than disabled ones,
  // in its own content and, for a Column Header, its sort button.
  #controlsOf(cell: HTMLElement): HTMLElement[] {
    const roots: (HTMLElement | ShadowRoot)[] = [cell];

    if (cell.shadowRoot) {
      roots.push(cell.shadowRoot);
    }

    return roots.flatMap((root) =>
      focusableElements(root).filter(
        (element) =>
          // The cells of a Table in it, which may have been a Data Grid's
          // before that Table's definition loaded.
          !(element instanceof TableCell) &&
          !(element instanceof TableColumnHeader) &&
          // The cell's arrow keys expand and collapse its row instead.
          !(cell instanceof TableCell && element === cell.privateToggle) &&
          !element.matches(':disabled') &&
          !element.closest('[hidden]'),
      ),
    );
  }

  // From a row's toggle cell, Right expands a collapsed row and Left
  // collapses an expanded one, as in the APG's treegrid. Left from a row
  // that isn't expanded, on its first cell, goes to its parent row. Returns
  // where focus goes, `true` when it stays, or `undefined` when the key is
  // left to move between cells.
  #expandOrCollapse(
    event: KeyboardEvent,
    { cell, cells, row }: Position,
  ): HTMLElement | true | undefined {
    const tree = row.privateTree;

    if (!tree || cell !== this.#treeCellOf(row)) {
      return undefined;
    }

    const isRtl = getComputedStyle(this).direction === 'rtl';
    const forward = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const back = isRtl ? 'ArrowRight' : 'ArrowLeft';

    if (event.key === forward && tree.isParent && !row.expanded) {
      row.expanded = true;

      return true;
    }

    if (event.key === back && tree.isParent && row.expanded) {
      row.expanded = false;

      return true;
    }

    const parentCell = tree.parent && this.#treeCellOf(tree.parent);

    if (event.key === back && cells.indexOf(cell) === 0 && parentCell) {
      return this.#stopsOf(parentCell).at(0);
    }

    return undefined;
  }

  // Made the Tab stop first, since a cell that isn't one may not be
  // focusable.
  #focus(stop: HTMLElement) {
    const row = this.virtual ? this.#positionOf(stop)?.row : undefined;

    // Rendered first, since one that isn't can't take focus.
    if (row) {
      this.privateScrollIntoView(row);
    }

    this.#setTabStop(stop);
    stop.focus();
  }

  // Whether a control keeps its arrow keys, because it edits text, itself or
  // in its shadow root, as a Text Field does, or moves focus or changes its
  // value with them, as a Radio Group and a Select do.
  #isEditing(control: HTMLElement) {
    return (
      control.matches(editingSelector) ||
      movesOwnFocus(control) ||
      Boolean(control.shadowRoot?.querySelector(editingSelector))
    );
  }

  #isOwn(element: Element) {
    let ancestor = element.parentElement;

    while (ancestor && !(ancestor instanceof Table)) {
      ancestor = ancestor.parentElement;
    }

    return ancestor === this;
  }

  // Where a key goes from `origin`, or `undefined` when it doesn't move.
  #next(
    event: KeyboardEvent,
    { cell, cells, row, stops }: Position,
    origin: HTMLElement,
    isInCell: boolean,
  ): HTMLElement | undefined {
    const isRtl = getComputedStyle(this).direction === 'rtl';
    const forward = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const back = isRtl ? 'ArrowRight' : 'ArrowLeft';

    // From a control in a cell, Left and Right move between the cell and its
    // controls, and stay in it.
    if (isInCell && (event.key === forward || event.key === back)) {
      const index = stops.findLastIndex((stop) =>
        this.#composedContains(stop, origin),
      );

      return clamped(stops, index + (event.key === forward ? 1 : -1));
    }

    // Rows without cells are passed over, and so are rows in a collapsed row.
    const grid = this.#shownRows
      .map((each) => (each === row ? cells : this.#cellsOf(each)))
      .filter((each) => each.length > 0);

    const rowIndex = grid.indexOf(cells);
    const cellIndex = cells.indexOf(cell);
    const isControl = event.ctrlKey || event.metaKey;

    // As many rows as fit in the window, and at least one.
    const page = Math.max(
      1,
      Math.floor(window.innerHeight / row.getBoundingClientRect().height),
    );

    const inRow = (index: number) => clamped(cells, index);

    const inColumn = (index: number) => {
      const target = clamped(grid, index);

      return clamped(target, Math.min(cellIndex, target.length - 1));
    };

    const target = {
      [back]: () => inRow(cellIndex - 1),
      [forward]: () => inRow(cellIndex + 1),
      ArrowDown: () => inColumn(rowIndex + 1),
      ArrowUp: () => inColumn(rowIndex - 1),
      End: () =>
        isControl
          ? clamped(clamped(grid, Infinity), Infinity)
          : inRow(cells.length - 1),
      Home: () => (isControl ? clamped(clamped(grid, 0), 0) : inRow(0)),
      PageDown: () => inColumn(rowIndex + page),
      PageUp: () => inColumn(rowIndex - page),
    }[event.key]?.();

    return target && this.#stopsOf(target).at(0);
  }

  // Which of its own cells an element is, or is in, with the cell's row,
  // the row's cells and where focus can land in the cell.
  #positionOf(element: HTMLElement): Position | undefined {
    let current: Element | null = element;

    while (current && current !== this) {
      const root = current.getRootNode();

      const row =
        current instanceof TableCell || current instanceof TableColumnHeader
          ? current.parentElement
          : root instanceof ShadowRoot &&
              current.matches('[part~="handle-cell"], [part~="selection-cell"]')
            ? root.host
            : null;

      if (row instanceof TableRow && this.#isOwn(row)) {
        const cell = current as HTMLElement;

        return {
          cell,
          cells: this.#cellsOf(row),
          row,
          stops: this.#stopsOf(cell),
        };
      }

      current = this.#composedParentOf(current);
    }

    return undefined;
  }

  // Control or Command with A, and Shift with Space. Returns whether it was
  // one of them.
  #selectWithShortcut(
    event: KeyboardEvent,
    { row }: Position,
    isOnCell: boolean,
  ) {
    const isControl = event.ctrlKey || event.metaKey;

    if (
      this.multiple &&
      isControl &&
      !event.shiftKey &&
      event.key.toLowerCase() === 'a'
    ) {
      event.preventDefault(); // So the page's text isn't selected
      row.dispatchEvent(new Event('private-select-all', { bubbles: true }));

      return true;
    }

    if (
      isOnCell &&
      event.shiftKey &&
      event.key === ' ' &&
      row.selectable &&
      !isControl
    ) {
      event.preventDefault(); // Prevent page scroll

      if (!row.disabled) {
        row.dispatchEvent(
          new CustomEvent('private-select', {
            bubbles: true,
            detail: { checked: !row.selected, shiftKey: false },
          }),
        );

        // Safari's VoiceOver doesn't say that a row was selected while focus
        // is on one of its cells, so in WebKit it's announced instead, as an
        // item in a Listbox is.
        if (isWebKit()) {
          announce(
            stringsFor(this, activeItemStrings).activeItem(row.privateText, {
              selected: row.selected,
            }),
            { notifier: document, source: this },
          );
        }
      }

      return true;
    }

    return false;
  }

  // Where focus can land in a cell: its only control, when it has one that
  // Moves the Tab stop to `stop`, from wherever it was.
  #setTabStop(stop: HTMLElement) {
    const previous = this.#tabStop;

    this.#active = stop;
    this.#tabStop = stop;

    for (const element of new Set([previous, stop])) {
      const position = element && this.#positionOf(element);

      if (position) {
        this.#updateCell(position.cell, position.stops, stop);
      }
    }
  }

  // doesn't edit text, or else the cell and then each of its controls. A
  // row's toggle cell is always a stop itself, since its arrow keys expand
  // and collapse the row.
  #stopsOf(cell: HTMLElement): HTMLElement[] {
    const controls = this.#controlsOf(cell);
    const [only] = controls;

    const isToggleCell =
      cell instanceof TableCell &&
      cell.parentElement instanceof TableRow &&
      this.#treeCellOf(cell.parentElement) === cell;

    if (
      only &&
      controls.length === 1 &&
      !this.#isEditing(only) &&
      !isToggleCell
    ) {
      return [only];
    }

    return [cell, ...controls];
  }

  // The Cell of a row whose toggle button expands and collapses it: its row
  // header, or else its first Cell.
  #treeCellOf(row: TableRow): TableCell | undefined {
    if (!row.privateTree) {
      return undefined;
    }

    const cells = [...row.children].filter(
      (child): child is TableCell => child instanceof TableCell,
    );

    return cells.find(({ rowHeader }) => rowHeader) ?? cells.at(0);
  }

  // The cell or control that's the Tab stop is in the page's Tab order, and
  // every other one in the cell is out of it.
  #updateCell(cell: HTMLElement, stops: HTMLElement[], tabbable?: HTMLElement) {
    const isTabbableInside =
      tabbable !== cell && tabbable !== undefined && stops.includes(tabbable);

    // A Cell or Column Header is a shadow root's host, and a host with a
    // negative `tabindex` takes what's in it, slotted content included, out of
    // the Tab order. So it has none while its control is the Tab stop, or
    // while it isn't a stop itself.
    if (cell.shadowRoot && (stops[0] !== cell || isTabbableInside)) {
      cell.removeAttribute('tabindex');
    } else {
      setTabIndex(cell, cell === tabbable ? 0 : -1);
    }

    for (const stop of stops) {
      if (stop !== cell) {
        setTabIndex(stop, stop === tabbable ? 0 : -1);
      }
    }
  }

  // One cell or control is in the page's Tab order, and every other cell and
  // control is out of it.
  #updateTabStops() {
    const tabbable = this.#tabbable;

    this.#tabStop = tabbable;

    // A row a `virtual` Data Grid hasn't rendered can't take focus, so it's
    // left as it is until it's rendered, which spares looking through
    // thousands of Cells each time.
    for (const row of this.privateRows) {
      if (!row.privateIsUnrendered) {
        for (const cell of this.#cellsOf(row)) {
          this.#updateCell(cell, this.#stopsOf(cell), tabbable);
        }
      }
    }

    // A custom element whose focus goes to its shadow root is only known to
    // once it's defined, so it's looked at again then. Each is waited on in
    // its own registry, which is a scoped one when it's in a shadow root that
    // has one.
    const waits = new Map<CustomElementRegistry, Set<string>>();

    for (const element of this.querySelectorAll(':not(:defined)')) {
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
