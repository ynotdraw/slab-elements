import {
  html,
  LitElement,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { when } from 'lit/directives/when.js';
import slab from './library/version.js';
import assertSlot from './library/assert-slot.js';
import GridListItem from './grid-list.item.class.js';
import ItemsController from './library/items-controller.js';
import ReorderController, {
  type MovedAnnouncement,
} from './library/reorder.js';
import required from './library/required.js';
import StringsController, { reorderStrings } from './library/strings.js';
import Virtualizer from './library/virtualizer.js';
import styles from './grid-list.styles.js';

// Controls whose arrow keys, Home and End move a caret or change a value, so
// they're theirs.
const editingSelector =
  'input:not([type="button"], [type="checkbox"], [type="color"], [type="file"], [type="image"], [type="radio"], [type="reset"], [type="submit"]), select, textarea, [contenteditable]:not([contenteditable="false"])';

// Only when it changes, since a `virtual` Grid List looks at every row on each
// update, and thousands of the same writes add up.
function setAttribute(element: Element, name: string, value: string | null) {
  if (element.getAttribute(name) !== value) {
    if (value === null) {
      element.removeAttribute(name);
    } else {
      element.setAttribute(name, value);
    }
  }
}

/**
 * A Grid List with no visual styles: a `[role=grid]` of rows, Grid List Items,
 * that can hold controls of their own, such as a Checkbox, buttons and links,
 * and that can be selected.
 *
 * It's a one-column APG grid, like React Aria's GridList. Tab reaches it once,
 * on the row focus was last in, or else on the first selected row, or else on
 * the first. Down and Up move focus between rows, skipping disabled ones, and
 * Home and End, with or without Control or Command, go to the first and last.
 * Right moves from a row to the first control in it, then to each control
 * after that, and back to the row from the last. Left goes the other way. In a
 * right-to-left Grid List, Left and Right swap. Escape moves from a control
 * back to its row. Typing moves to the next row whose text starts with what's
 * typed. A control that edits text, such as a text `<input>`, keeps its arrow
 * keys, Home and End, and so does one that handles a key itself and cancels
 * it.
 *
 * Rows aren't selected unless `selectable` or `multiple` is set. Then Space,
 * Enter and a click on a row, but not on a control in it, select the row, or
 * toggle it when `multiple`, which makes rows selectable without
 * `selectable`. With `multiple`, Shift with Down
 * or Up moves and toggles, Shift with Space selects every row from the one
 * last selected to the focused one, and Control or Command with Shift and Home
 * or End selects every one from the focused row to the first or last, moving
 * there. Control or Command with A selects every enabled row, or none when
 * they all are already. These are the APG's keys for a multi-select grid.
 *
 * With `reorderable`, the user moves rows. Drag one, by anywhere but a
 * control in it, and drop it before or after another. Or hold Control or
 * Command and Shift and press Up or Down to move the focused row past the one
 * beside it. The row is moved in the DOM, dispatches "move", and
 * screenreaders are told where it is now, such as "Driveway moved to position
 * 2 of 3". Change what they're told with `movedLabel`. A touch drags a row once
 * it's pressed and held for half a second, so a swipe still scrolls.
 *
 * Put controls in it that take focus themselves, such as `<button>`s, links
 * and Slab's own Checkbox. Each row takes them out of the page's Tab order, so
 * Tab leaves the Grid List rather than stopping at each.
 *
 * With `virtual`, only the rows in or near view are laid out, for a Grid List
 * with thousands, and spacers take the room of the rest. The rows are still
 * all there, so the keys, typeahead and selection reach every one, and the
 * grid scrolls to whichever is focused. The grid gets `aria-rowcount` and each
 * row `aria-rowindex`, so screenreaders still count every row.
 *
 * Style it through its part, and each row through its part and states.
 *
 * @attr {string} label - Names the grid list.
 * @attr {string} [instructions-label] - Describes the grid to screenreaders while it's `reorderable`, with the keys that move a row. "To move the active item…" in English when unset.
 * @attr {boolean} [multiple=false] - Whether more than one row can be selected. Rows are selectable when it's set, without `selectable`.
 * @attr {boolean} [reorderable=false] - Lets the user move rows, by dragging them or with the keyboard.
 * @attr {boolean} [selectable=false] - Whether a row can be selected.
 * @attr {boolean} [virtual=false] - Lays out only the rows in or near view, for a Grid List with thousands. Give `::part(grid)` a block size so it scrolls. Rows are taken to be the same height as each other.
 *
 * @slot {GridListItem}
 *
 * @csspart grid - The rows
 *
 * @fires {Event} change - When the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 *
 * @readonly
 * @prop {GridListItem[]} items - Its Grid List Items, in order.
 *
 * @prop {MovedAnnouncement} movedLabel - What screenreaders are told when a row is moved, from its text and where it is, from 1. "Driveway moved to position 2 of 3" and so on in English when unset.
 *
 * @readonly
 * @prop {GridListItem | null} selectedItem - The first selected item, or `null`.
 *
 * @readonly
 * @prop {GridListItem[]} selectedItems - Every selected item, in order.
 */
export default class GridList extends LitElement {
  /**
   * Names the grid list.
   */
  @property({ reflect: true })
  @required
  label?: string;

  /**
   * Describes the grid to screenreaders while it's `reorderable`, with the
   * keys that move a row. "To move the active item…" in English when unset.
   */
  @property({ attribute: 'instructions-label', reflect: true })
  instructionsLabel?: string;

  /**
   * What screenreaders are told when a row is moved, from its text and where
   * it is, from 1. "Driveway moved to position 2 of 3" and so on in English
   * when unset.
   */
  @property({ attribute: false })
  movedLabel: MovedAnnouncement = (...arguments_) =>
    this.#strings.value.reorderMoved(...arguments_);

  /**
   * Whether more than one row can be selected. Rows are selectable when it's
   * set, without `selectable`.
   */
  @property({ reflect: true, type: Boolean })
  multiple = false;

  /**
   * Lets the user move rows, by dragging them or with the keyboard.
   */
  @property({ reflect: true, type: Boolean })
  reorderable = false;

  /**
   * Whether a row can be selected.
   */
  @property({ reflect: true, type: Boolean })
  selectable = false;

  /**
   * Lays out only the rows in or near view, for a Grid List with thousands.
   * Give `::part(grid)` a block size so it scrolls. Rows are taken to be the
   * same height as each other.
   */
  @property({ reflect: true, type: Boolean })
  virtual = false;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  get items(): GridListItem[] {
    return this.#items.items;
  }

  get selectedItem(): GridListItem | null {
    return this.selectedItems.at(0) ?? null;
  }

  get selectedItems(): GridListItem[] {
    return this.items.filter(({ selected }) => selected);
  }

  override focus(options?: FocusOptions) {
    const item = this.#tabbableItem;

    // Rendered first, since one that's scrolled away from is out of view.
    if (item && this.virtual) {
      this.#virtualizer.scrollIntoView(item);
    }

    item?.focus(options);
  }

  override render() {
    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    return html`<div
        aria-describedby=${ifDefined(
          this.reorderable ? 'instructions' : undefined,
        )}
        aria-label=${ifDefined(this.label)}
        aria-multiselectable=${ifDefined(this.multiple ? 'true' : undefined)}
        aria-rowcount=${ifDefined(this.virtual ? this.items.length : undefined)}
        part="grid"
        role="grid"
        @click=${this.#onClick}
        @focusin=${this.#onFocusIn}
        @keydown=${this.#onKeydown}
        ${ref(this.#gridElementRef)}
      >
        ${this.#renderSpacer(this.#spacerBeforeElementRef)}

        <!-- The rows -->
        <slot ${assertSlot([GridListItem])} ${ref(this.#slotElementRef)}>
          <!-- @type {GridListItem} -->
        </slot>

        ${this.#renderSpacer(this.#spacerAfterElementRef)}
      </div>

      ${when(
        this.reorderable,
        () =>
          html`<span hidden id="instructions"
            >${
              this.instructionsLabel ?? this.#strings.value.reorderInstructions
            }</span
          >`,
      )}`;
  }

  override updated(changes: PropertyValues<this>) {
    // Down to one when it stops being `multiple`: the last selected, the one a
    // native `<select>` keeps.
    if (changes.get('multiple') === true && !this.multiple && this.selectable) {
      const last = this.selectedItems.at(-1);

      if (last) {
        this.#selectOnly(last);
      }
    }

    this.#updateItems();

    // Last, so it measures what's been rendered.
    this.#virtualizer.update();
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

    this.addEventListener('private-selected-change', this.#onSelectedChange);
  }

  // The row the user last selected, where Shift with Space selects from.
  #anchor?: GridListItem;

  #gridElementRef = createRef<HTMLDivElement>();

  // The active row is the one focus was last in. It's focused rather than
  // pointed at, so there's no `aria-activedescendant`.
  #items = new ItemsController(this, {
    itemClass: GridListItem,
    onChange: () => {
      this.requestUpdate();
    },
    scrollIntoView: (item) => {
      this.#virtualizer.scrollIntoView(item);
    },
    slot: () => this.#slotElementRef.value,
  });

  #reorder = new ReorderController<GridListItem>(this, {
    // Anywhere on a row but a control in it, which has its own press.
    dragItemOf: (event) => {
      const path = event.composedPath();
      const item = this.items.find((each) => path.includes(each));

      const isOnControl = item?.controls.some((control) =>
        path.includes(control),
      );

      return item && !item.disabled && !isOnControl ? item : undefined;
    },
    focus: (item) => {
      item.focus({ preventScroll: true });
    },
    isEnabled: () => this.reorderable,
    labelOf: (item) => item.text,
    movedLabel: () => this.movedLabel,
    scrollIntoView: (item) => {
      this.#virtualizer.scrollIntoView(item);
    },
    siblingsOf: () => this.items,
    touch: 'hold',
  });

  #slotElementRef = createRef<HTMLSlotElement>();

  #spacerAfterElementRef = createRef<HTMLDivElement>();

  #spacerBeforeElementRef = createRef<HTMLDivElement>();

  #strings = new StringsController(this, reorderStrings);

  // The row with the Tab stop is kept, scrolled away from or not, so Tab
  // still reaches it and focus stays in it.
  #virtualizer = new Virtualizer<GridListItem>(this, {
    activeRow: () => this.#tabbableItem ?? null,
    isEnabled: () => this.virtual,
    rows: () => this.items,
    scroller: () => this.#gridElementRef.value,
    shownRows: () => this.items,
    spacers: () => [
      this.#spacerBeforeElementRef.value,
      this.#spacerAfterElementRef.value,
    ],
  });

  get #isSelectable() {
    return this.selectable || this.multiple;
  }

  // Where Tab lands: the active row, or else the first selected one, or else
  // the first.
  get #tabbableItem() {
    const navigable = this.#items.navigableItems;

    return (
      this.#items.activeItem ??
      navigable.find(({ selected }) => selected) ??
      navigable.at(0)
    );
  }

  #onClick = (event: MouseEvent) => {
    if (this.#reorder.isClickAfterDrag() || !this.#isSelectable) {
      return;
    }

    const path = event.composedPath();
    const item = this.#itemOf(event.target);

    // A click on a control in a row is the control's.
    const isOnControl = item?.controls.some((control) => {
      return path.includes(control);
    });

    if (!item || item.disabled || isOnControl) {
      return;
    }

    if (this.multiple) {
      this.#toggle(item);
    } else {
      this.#select(item);
    }
  };

  // Remembered as the active row, so Tab comes back to it.
  #onFocusIn = (event: FocusEvent) => {
    // Firefox makes what scrolls a Tab stop of its own, while it's `virtual`,
    // before every row. Tab moves on to the row that's the Grid List's.
    // Chromium doesn't, so its coverage can't reach this.
    /* v8 ignore next 5 */
    if (event.composedPath()[0] === this.#gridElementRef.value) {
      this.focus();

      return;
    }

    const item = this.#itemOf(event.target);

    if (item && !item.disabled) {
      this.#items.activeItem = item;
      this.#updateItems();
    }
  };

  #onKeydown = (event: KeyboardEvent) => {
    const item = this.#itemOf(event.target);

    // A disabled row's controls are left to themselves.
    if (!item || item.disabled || event.defaultPrevented) {
      return;
    }

    const isOnRow = event.target === item;
    const isControl = event.ctrlKey || event.metaKey;

    // The element inside a custom element's shadow root, such as a Text
    // Field's `<input>`, rather than the custom element.
    const [origin] = event.composedPath();

    const isEditingText =
      !isOnRow && origin instanceof Element && origin.matches(editingSelector);

    if (!isEditingText && this.#reorder.keydown(event, item)) {
      return;
    }

    // Shift+Tab from a control would otherwise land on its row, which is
    // before it and in the Tab order. From the row, it leaves the Grid List,
    // as Tab from a control does.
    if (event.key === 'Tab' && event.shiftKey) {
      this.#leaveScroller();

      if (!isOnRow) {
        item.focus();
      }

      return;
    }

    // Escape leaves a control, even one that edits text, for its row, the
    // APG grid's way out of a control that keeps the arrow keys.
    if (event.key === 'Escape' && !isOnRow) {
      event.preventDefault(); // So a Dialog it's in stays open
      item.focus();

      return;
    }

    if (isEditingText || event.altKey) {
      return;
    }

    if (
      isOnRow &&
      isControl &&
      this.multiple &&
      this.#selectWithShortcut(event, item)
    ) {
      return;
    }

    const items = this.#items;

    const move = {
      ArrowDown: () => items.next(),
      ArrowUp: () => items.previous(),
      End: () => items.last(),
      Home: () => items.first(),
    }[event.key];

    // Modifiers are left alone, other than the ones above and Control or
    // Command with Home and End, so the browser's and the operating system's
    // shortcuts still work.
    if (move && (!isControl || event.key === 'Home' || event.key === 'End')) {
      event.preventDefault(); // Prevent page scroll

      const next = move();

      next?.focus();

      // Moving and toggling, as in a Listbox.
      if (
        next &&
        next !== item &&
        this.multiple &&
        event.shiftKey &&
        (event.key === 'ArrowDown' || event.key === 'ArrowUp')
      ) {
        this.#toggle(next);
      }

      return;
    }

    if (isControl) {
      return;
    }

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); // Prevent page scroll
      this.#moveWithinRow(event, item);

      return;
    }

    // The rest are the row's own. On a control, they're the control's.
    if (!isOnRow) {
      return;
    }

    // Space is part of what's being typed while there is something, so "Read
    // me" can be typed out, rather than selecting part-way.
    const isCharacter = [...event.key].length === 1;

    if (isCharacter && (event.key !== ' ' || items.isTyping)) {
      event.preventDefault(); // Prevent page scroll on Space
      items.typeahead(event.key)?.focus();

      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault(); // Prevent page scroll and form submission

      if (this.multiple && event.shiftKey && event.key === ' ') {
        this.#selectRange(this.#anchor ?? item, item);
      } else if (this.multiple) {
        this.#toggle(item);
      } else if (this.selectable) {
        this.#select(item);
      }
    }
  };

  #onSelectedChange = (event: Event) => {
    if (
      !this.multiple &&
      event.target instanceof GridListItem &&
      event.target.selected &&
      this.items.includes(event.target)
    ) {
      this.#selectOnly(event.target);
    }
  };

  #dispatchChange() {
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  // The Grid List's own row that an event happened in, rather than one in a
  // Grid List nested in it.
  #itemOf(target: EventTarget | null) {
    return this.items.find((item) => {
      return target instanceof Node && item.contains(target);
    });
  }

  // Shift with Tab leaves a `virtual` Grid List, rather than stopping at what
  // scrolls, which Firefox makes a Tab stop. It's out of the Tab order only
  // until focus has moved, as a Data Grid's is, so the grid isn't focusable
  // otherwise.
  #leaveScroller() {
    const grid = this.#gridElementRef.value;

    if (!this.virtual || !grid) {
      return;
    }

    grid.setAttribute('tabindex', '-1');

    setTimeout(() => {
      grid.removeAttribute('tabindex');
    });
  }

  // From the row to each of its controls and back to the row, in the reading
  // direction.
  #moveWithinRow(event: KeyboardEvent, item: GridListItem) {
    const stops = [item, ...item.controls];

    // The row, at 0, when focus isn't on one of its controls.
    const current = stops.findLastIndex((stop) => {
      return event.target instanceof Node && stop.contains(event.target);
    });

    const isRtl = getComputedStyle(this).direction === 'rtl';
    const forward = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const step = event.key === forward ? 1 : -1;

    stops.at((current + step) % stops.length)?.focus();
  }

  // Where the rows that aren't rendered would be, while `virtual`. Hidden from
  // the accessibility tree, which has room only for rows in a grid.
  #renderSpacer(reference: ReturnType<typeof createRef<HTMLDivElement>>) {
    return when(
      this.virtual,
      () =>
        html`<div
          aria-hidden="true"
          data-test="spacer"
          ${ref(reference)}
        ></div>`,
    );
  }

  // What the user's Enter, Space and clicks do when `single`. "change" is only
  // for the user's selections.
  #select(item: GridListItem) {
    this.#anchor = item;

    if (item.selected) {
      return;
    }

    this.#selectOnly(item);
    this.#dispatchChange();
  }

  // Every enabled row, or none when they all are.
  #selectAll() {
    const enabled = this.items.filter(({ disabled }) => !disabled);
    const isAllSelected = enabled.every(({ selected }) => selected);

    for (const item of enabled) {
      item.selected = !isAllSelected;
    }

    this.#dispatchChange();
  }

  #selectOnly(selected: GridListItem) {
    selected.selected = true;

    for (const item of this.items) {
      if (item !== selected) {
        item.selected = false;
      }
    }
  }

  // Every enabled row from one to the other, both included, adding to what's
  // selected. From only `to` when `from` is no longer one of them.
  #selectRange(from: GridListItem, to: GridListItem) {
    const navigable = this.#items.navigableItems;
    const end = navigable.indexOf(to);
    const start = navigable.includes(from) ? navigable.indexOf(from) : end;

    const range = navigable.slice(
      Math.min(start, end),
      Math.max(start, end) + 1,
    );

    const isChange = range.some(({ selected }) => !selected);

    for (const item of range) {
      item.selected = true;
    }

    if (isChange) {
      this.#dispatchChange();
    }
  }

  // Control or Command with A, or with Shift and Home or End. Returns whether
  // it was one of them.
  #selectWithShortcut(event: KeyboardEvent, item: GridListItem) {
    if (!event.shiftKey && event.key.toLowerCase() === 'a') {
      event.preventDefault(); // So the page's text isn't selected
      this.#selectAll();

      return true;
    }

    if (event.shiftKey && (event.key === 'Home' || event.key === 'End')) {
      event.preventDefault(); // Prevent page scroll

      const navigable = this.#items.navigableItems;
      const to = navigable.at(event.key === 'Home' ? 0 : -1);

      if (to) {
        this.#selectRange(item, to);
        to.focus();
      }

      return true;
    }

    return false;
  }

  // What the user's Enter, Space and clicks do when `multiple`.
  #toggle(item: GridListItem) {
    item.selected = !item.selected;

    if (item.selected) {
      this.#anchor = item;
    }

    this.#dispatchChange();
  }

  // One row is in the page's Tab order. A disabled one can't be focused at
  // all, even by a click. While it's `virtual`, rows that aren't rendered
  // aren't in the accessibility tree either, so each says where it is, as the
  // grid says how many there are.
  #updateItems() {
    const tabbable = this.#tabbableItem;

    for (const [index, item] of this.items.entries()) {
      item.selectable = this.#isSelectable;

      setAttribute(
        item,
        'tabindex',
        item.disabled ? null : item === tabbable ? '0' : '-1',
      );

      setAttribute(
        item,
        'aria-rowindex',
        this.virtual ? String(index + 1) : null,
      );
    }
  }
}
