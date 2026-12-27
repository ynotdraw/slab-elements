import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { when } from 'lit/directives/when.js';
import LitElement from './library/lit-element.js';
import slab from './library/version.js';
import announce from './library/announce.js';
import assertSlot from './library/assert-slot.js';
import ItemsController from './library/items-controller.js';
import required from './library/required.js';
import StringsController, { treeStrings } from './library/strings.js';
import Virtualizer from './library/virtualizer.js';
import TreeItem from './tree.item.class.js';
import styles from './tree.styles.js';

type Announcement = (
  label: string,
  parent: string | null,
  position: number,
  total: number,
) => string;

// Where a moved Tree Item goes: before or after another, or inside it, as its
// last child.
interface Drop {
  item: TreeItem;
  position: 'after' | 'before' | 'inside';
}

interface Drag {
  item: TreeItem;
  pointerId: number;

  // Where it was pressed, until it's moved far enough to be a drag.
  x: number;
  y: number;

  isDragging: boolean;
  drop?: Drop;
}

/**
 * A tree with no visual styles: a `[role=tree]` of Tree Items, which nest, to
 * select one or, when `multiple` is set, more from.
 *
 * It's the APG's tree view. Focus stays on the tree, and its
 * `aria-activedescendant` points at the active Tree Item, which is the first
 * one or the selected one until the user moves. Down and Up move through the
 * Tree Items that can be seen, skipping disabled ones, and Home and End go to
 * the first and last. Right expands a collapsed Tree Item, or moves to the
 * first child of an expanded one. Left collapses an expanded Tree Item, or
 * moves to the parent of one that isn't. `*` expands every Tree Item with
 * children at the active one's level. Typing moves to the next Tree Item whose
 * label starts with what was typed. Enter, Space and a click select the active
 * Tree Item, and a click expands or collapses one that has children. In a
 * right-to-left tree, Left expands and Right collapses.
 *
 * When `multiple` is set, Enter, Space and a click toggle the Tree Item
 * instead, and Shift with the Down or Up arrow moves and toggles. Shift with
 * Space selects every Tree Item that can be seen from the one last selected to
 * the active one, and Control or Command with Shift and Home or End selects
 * every one from the active one to the first or last, moving there. Control or
 * Command with A selects every enabled Tree Item, at every depth, or none when
 * they all are already. These are the APG's keys for a multi-select tree.
 *
 * With `virtual`, only the Tree Items in or near view are laid out, for a
 * tree with thousands. Give `::part(tree)` a block size so it scrolls. Each
 * rendered Tree Item gets `aria-posinset` and `aria-setsize`, counted among
 * its siblings.
 *
 * With `reorderable`, the user moves Tree Items. Drag one by its label and
 * drop it before or after another, or on the middle of one to put it inside,
 * as its last child. Or hold Control or Command and Shift and press Up or Down
 * to move the active one among its siblings, Right to move it into the one
 * above it, and Left to move it out of its parent. The Tree Item is moved in
 * the DOM, dispatches "move", and screenreaders are told where it is now, such
 * as "Roof moved to position 1 of 2 in Framing". Change what they're told with
 * `movedLabel`. Touch doesn't drag, so a tree can still be scrolled by touch.
 *
 * For children that load when their parent is expanded, make the parent
 * `expandable`, load its children on its "toggle", and set its `busy` while
 * they load.
 *
 * Style it through its part, and each Tree Item through its own parts and
 * states.
 *
 * @attr {string} label - Names the tree.
 * @attr {string} [instructions-label] - Describes the tree to screenreaders while it's `reorderable`, with the keys that move a Tree Item. "To move the active item…" in English when unset.
 * @attr {boolean} [multiple=false] - Lets more than one be selected at a time.
 * @attr {boolean} [reorderable=false] - Lets the user move Tree Items, by dragging them or with the keyboard.
 * @attr {boolean} [virtual=false] - Lays out only the Tree Items in or near view, for a tree with thousands. Give `::part(tree)` a block size so it scrolls. Tree Items are taken to be the same height as each other, and their `::part(group)` to add no height of its own.
 *
 * @slot {TreeItem}
 *
 * @csspart tree - The Tree Items
 *
 * @fires {Event} change - When the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 *
 * @readonly
 * @prop {TreeItem[]} items - Every Tree Item, at every depth, in order.
 *
 * @prop {Announcement} movedLabel - What screenreaders are told when a Tree Item is moved, from its label, its parent's, or `null` at the top, and where it is among its siblings, from 1. "Roof moved to position 1 of 2 in Framing" and so on in English when unset.
 *
 * @readonly
 * @prop {TreeItem | null} selectedItem - The first selected Tree Item, or `null`.
 *
 * @readonly
 * @prop {TreeItem[]} selectedItems - Every selected Tree Item, at every depth, in order.
 */
export default class Tree extends LitElement {
  /**
   * Names the tree.
   */
  @property({ reflect: true })
  @required
  label?: string;

  /**
   * Describes the tree to screenreaders while it's `reorderable`, with the
   * keys that move a Tree Item. "To move the active item…" in English when
   * unset.
   */
  @property({ attribute: 'instructions-label', reflect: true })
  instructionsLabel?: string;

  /**
   * What screenreaders are told when a Tree Item is moved, from its label, its
   * parent's, or `null` at the top, and where it is among its siblings, from
   * 1. "Roof moved to position 1 of 2 in Framing" and so on in English when
   * unset.
   */
  @property({ attribute: false })
  movedLabel: Announcement = (...arguments_) =>
    this.#strings.value.treeMoved(...arguments_);

  @property({ reflect: true, type: Boolean })
  multiple = false;

  /**
   * Lets the user move Tree Items, by dragging them or with the keyboard.
   */
  @property({ reflect: true, type: Boolean })
  reorderable = false;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * Lays out only the Tree Items in or near view, for a tree with thousands.
   * Give `::part(tree)` a block size so it scrolls. Tree Items are taken to be
   * the same height as each other, and their `::part(group)` to add no height
   * of its own.
   */
  @property({ reflect: true, type: Boolean })
  virtual = false;

  /** @internal For Slab's own subclasses. Not public API. */
  protected readonly isTreeFocusable: boolean = true;

  /**
   * Every Tree Item, at every depth, in order.
   */
  get items(): TreeItem[] {
    return this.#flatten(this.#topLevelItems, () => true);
  }

  get selectedItem(): TreeItem | null {
    return this.selectedItems.at(0) ?? null;
  }

  /**
   * Every selected Tree Item, at every depth, in order.
   */
  get selectedItems(): TreeItem[] {
    return this.items.filter(({ selected }) => selected);
  }

  /** @internal For Slab's own subclasses. Not public API. */
  protected get activeDescendantElement(): HTMLElement | undefined {
    return this.#treeElementRef.value;
  }

  /**
   * @internal For Slab's own subclasses. Not public API.
   * @default null
   */
  protected get activeItem(): TreeItem | null {
    return this.#items.activeItem;
  }

  protected set activeItem(item: TreeItem | null) {
    this.#items.activeItem = item;
  }

  /**
   * @internal For Slab's own subclasses. Not public API. Whether the user is
   * part-way through typing a label, during which Space is part of what's
   * typed.
   */
  protected get isTyping(): boolean {
    return this.#items.isTyping;
  }

  /** @internal For Slab's own subclasses. Not public API. */
  protected get navigableItems(): TreeItem[] {
    return this.#items.navigableItems;
  }

  /** @internal For Slab's own subclasses. Not public API. */
  protected dispatchChange(): void {
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  override focus(options?: FocusOptions) {
    this.#treeElementRef.value?.focus(options);
  }

  /** @internal For Slab's own subclasses. Not public API. */
  protected handleKeydown(event: KeyboardEvent): void {
    this.#onKeydown(event);
  }

  /** @internal For Slab's own subclasses. Not public API. */
  protected isActiveDescendantShown(): boolean {
    return true;
  }

  /**
   * @internal For Slab's own subclasses. Not public API. Whether the user can
   * select a Tree Item, which a disabled one never is.
   */
  protected isSelectable(item: TreeItem): boolean {
    return !item.disabled;
  }

  override render() {
    return html`${this.renderTree()}`;
  }

  /** @internal For Slab's own subclasses. Not public API. */
  protected renderTree(): unknown {
    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    //
    // The tree's clicks are its Tree Items', and its keyboard is
    // `#onKeydown`. A subclass whose focus is elsewhere, such as Tree
    // Select's combobox, leaves the tree out of the tab order.
    return html`<div
        aria-describedby=${ifDefined(this.reorderable ? 'instructions' : undefined)}
        aria-label=${ifDefined(this.label)}
        aria-multiselectable=${this.multiple ? 'true' : 'false'}
        id="tree"
        part="tree"
        role="tree"
        tabindex=${ifDefined(this.isTreeFocusable ? 0 : undefined)}
        @click=${this.#onClick}
        @focus=${this.#onFocus}
        @keydown=${this.#onKeydown}
        @lostpointercapture=${this.#onLostPointerCapture}
        @pointerdown=${this.#onPointerDown}
        @pointermove=${this.#onPointerMove}
        @pointerup=${this.#onPointerUp}
        ${ref(this.#treeElementRef)}
      >
        ${this.#renderSpacer(this.#spacerBeforeElementRef)}

        <!-- The Tree Items -->
        <slot ${assertSlot([TreeItem])} ${ref(this.#slotElementRef)}>
          <!-- @type {TreeItem} -->
        </slot>

        ${this.#renderSpacer(this.#spacerAfterElementRef)}
      </div>

      ${when(
        this.reorderable,
        () =>
          html`<span hidden id="instructions"
            >${this.instructionsLabel ?? this.#strings.value.treeInstructions}</span
          >`,
      )}`;
  }

  override updated(changes: PropertyValues<this>) {
    // Down to one when it stops being `multiple`: the last selected, the one a
    // native `<select>` keeps.
    if (changes.get('multiple') === true && !this.multiple) {
      const last = this.selectedItems.at(-1);

      if (last) {
        this.#selectOnly(last);
      }
    }

    // Last, so it measures what's been rendered.
    if (this.virtual) {
      this.#allItems = this.items;
      this.#shownItems = this.#items.items;
    }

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

    this.addEventListener('private-expanded-change', this.#onExpandedChange);
    this.addEventListener('private-selected-change', this.#onSelectedChange);
  }

  // Every Tree Item, at every depth, as of its last update while `virtual`,
  // which it looks at each time it's scrolled.
  #allItems: TreeItem[] = [];

  // The Tree Item the user last selected, where Shift with Space selects from.
  #anchor?: TreeItem;

  // The Tree Item being pressed or dragged, while `reorderable`.
  #drag?: Drag;

  // Whether a drag just ended, so the click that may follow it is ignored.
  #isDragged = false;

  // Every Tree Item that can be seen: the top-level ones, and the children of
  // each expanded one.
  #items = new ItemsController(this, {
    activeDescendantElement: () => this.activeDescendantElement,
    isActiveDescendantShown: () => this.isActiveDescendantShown(),
    itemClass: TreeItem,
    items: () => this.#flatten(this.#topLevelItems, ({ expanded }) => expanded),
    onChange: () => {
      this.requestUpdate();
    },
    scrollIntoView: (item) => {
      this.#virtualizer.scrollIntoView(item);
    },
    slot: () => this.#slotElementRef.value,
  });

  // The Tree Items that can be seen, as of its last update while `virtual`.
  #shownItems: TreeItem[] = [];

  #slotElementRef = createRef<HTMLSlotElement>();

  #spacerAfterElementRef = createRef<HTMLDivElement>();

  #spacerBeforeElementRef = createRef<HTMLDivElement>();

  #strings = new StringsController(this, treeStrings);

  #treeElementRef = createRef<HTMLDivElement>();

  #virtualizer = new Virtualizer<TreeItem>(this, {
    activeRow: () => this.#items.activeItem,
    isEnabled: () => this.virtual,
    onRenderingChange: () => {
      this.#updateHidden();
    },
    rows: () => this.#allItems,
    scroller: () => this.#treeElementRef.value,
    // Counted among its siblings, the way a browser counts a tree's items.
    setOf: (item) => item.parentElement,
    shownRows: () => this.#shownItems,
    spacers: () => [
      this.#spacerBeforeElementRef.value,
      this.#spacerAfterElementRef.value,
    ],
  });

  // Assigned elements rather than children, so a Tree Item nested in another
  // component doesn't count.
  get #topLevelItems() {
    return (this.#slotElementRef.value?.assignedElements() ?? []).filter(
      (element) => element instanceof TreeItem,
    );
  }

  #onClick = (event: MouseEvent) => {
    // A drag isn't a click, though a browser may dispatch one after it.
    if (this.#isDragged) {
      this.#isDragged = false;
      return;
    }

    const item = this.#itemOf(event);

    if (!item || item.disabled || !this.items.includes(item)) {
      return;
    }

    this.#items.activeItem = item;

    // One that can't be selected, such as a parent in a Tree Select, is only
    // expanded or collapsed.
    if (this.isSelectable(item) && this.multiple) {
      this.#toggle(item);
    } else if (this.isSelectable(item)) {
      this.#select(item);
    }

    if (item.privateIsParent) {
      item.expanded = !item.expanded;
    }
  };

  // A collapsed Tree Item's children can't be seen, so the active one moves up
  // to it rather than being lost.
  #onExpandedChange = (event: Event) => {
    const active = this.#items.activeItem;

    // In WebKit, which doesn't pass the active item on to screenreaders, so
    // "expanded" or "collapsed" is said.
    if (event.target === active) {
      this.#items.announceActiveItem();
    }

    if (
      event.target instanceof TreeItem &&
      !event.target.expanded &&
      active &&
      active !== event.target &&
      event.target.contains(active)
    ) {
      this.#items.activeItem = event.target;
    }

    this.requestUpdate();
  };

  // Where the user left off, or else the selected Tree Item, or else the
  // first.
  #onFocus = () => {
    if (!this.#items.activeItem) {
      const selected = this.selectedItem;

      this.#items.activeItem =
        selected && this.#items.navigableItems.includes(selected)
          ? selected
          : (this.#items.navigableItems.at(0) ?? null);
    }
  };

  #onKeydown = (event: KeyboardEvent) => {
    const items = this.#items;
    const active = items.activeItem;
    const isControl = event.ctrlKey || event.metaKey;

    // A drag is put back, as Escape puts back what a native drag carries.
    if (this.#drag?.isDragging && event.key === 'Escape') {
      event.preventDefault(); // So a Dialog it's in doesn't close as well
      this.#endDrag(false);

      return;
    }

    // An outliner's keys for moving a row.
    if (
      this.reorderable &&
      active &&
      isControl &&
      event.shiftKey &&
      !event.altKey
    ) {
      const drops = this.#keyboardDrops(active);

      if (event.key in drops) {
        event.preventDefault(); // Prevent page scroll

        const drop = drops[event.key];

        if (drop) {
          this.#move(active, drop);
        }

        return;
      }
    }

    if (this.multiple && isControl && !event.altKey) {
      if (!event.shiftKey && event.key.toLowerCase() === 'a') {
        event.preventDefault(); // So the page's text isn't selected
        this.#selectAll();

        return;
      }

      if (event.shiftKey && (event.key === 'Home' || event.key === 'End')) {
        event.preventDefault(); // Prevent page scroll

        const from = active;
        const to = event.key === 'Home' ? items.first() : items.last();

        if (from && to) {
          this.#selectRange(from, to);
        }

        return;
      }
    }

    // Modifiers are left alone, other than the ones above, so the browser's
    // and the operating system's shortcuts still work.
    if (event.altKey || isControl) {
      return;
    }

    if (event.key === '*') {
      event.preventDefault(); // So it isn't taken for typeahead

      if (active) {
        this.#expandSiblings(active);
      }

      return;
    }

    // Space is part of what's being typed while there is something, so "Read
    // me" can be typed out, rather than selecting part-way.
    const isCharacter = [...event.key].length === 1;

    if (isCharacter && (event.key !== ' ' || items.isTyping)) {
      event.preventDefault(); // Prevent page scroll on Space
      items.typeahead(event.key);

      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault(); // Prevent page scroll and form submission

      if (!active) {
        return;
      }

      // One that can't be selected, such as a parent in a Tree Select, is
      // expanded or collapsed instead.
      if (!this.isSelectable(active)) {
        if (active.privateIsParent) {
          active.expanded = !active.expanded;
        }

        return;
      }

      const wasSelected = active.selected;

      if (this.multiple && event.shiftKey && event.key === ' ') {
        this.#selectRange(this.#anchor ?? active, active);
      } else if (this.multiple) {
        this.#toggle(active);
      } else {
        this.#select(active);
      }

      // In WebKit, which doesn't pass the active item on to screenreaders, so
      // "selected" is said, or the item is read without it once it isn't.
      if (active.selected !== wasSelected) {
        this.#items.announceActiveItem();
      }

      return;
    }

    // Right expands and Left collapses, swapped where the tree is right to
    // left, so the key always points the way the children are indented.
    const isRtl = getComputedStyle(this).direction === 'rtl';
    const expandKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const collapseKey = isRtl ? 'ArrowRight' : 'ArrowLeft';

    if (event.key === expandKey && active) {
      event.preventDefault(); // Prevent page scroll

      if (active.privateIsParent && !active.expanded) {
        active.expanded = true;
      } else if (active.expanded) {
        items.activeItem =
          active.items.find((item) => !item.disabled) ?? active;
      }

      return;
    }

    if (event.key === collapseKey && active) {
      event.preventDefault(); // Prevent page scroll

      if (active.expanded) {
        active.expanded = false;
      } else if (active.parentElement instanceof TreeItem) {
        items.activeItem = active.parentElement;
      }

      return;
    }

    const move = {
      ArrowDown: () => items.next(),
      ArrowUp: () => (active ? items.previous() : items.first()),
      End: () => items.last(),
      Home: () => items.first(),
    }[event.key];

    if (move) {
      event.preventDefault(); // Prevent page scroll

      const next = move();

      // Moving and toggling, as in a Listbox.
      if (
        next &&
        next !== active &&
        this.isSelectable(next) &&
        this.multiple &&
        event.shiftKey &&
        (event.key === 'ArrowDown' || event.key === 'ArrowUp')
      ) {
        this.#toggle(next);
      }
    }
  };

  // After "pointerup" and "pointercancel" both, so a drag the browser takes
  // over still ends.
  #onLostPointerCapture = () => {
    this.#endDrag(true);
  };

  // Not a drag until it moves, so a click is still a click. Its default is
  // prevented, so the drag doesn't select text on its way, which also stops
  // the tree from being focused, so it's focused here instead.
  #onPointerDown = (event: PointerEvent) => {
    this.#isDragged = false;

    const item = this.#itemOf(event);

    if (
      !this.reorderable ||
      !item?.privateLabel ||
      item.disabled ||
      event.button !== 0 ||
      event.pointerType === 'touch' ||
      !event.composedPath().includes(item.privateLabel)
    ) {
      return;
    }

    event.preventDefault();
    this.focus({ preventScroll: true });

    this.#drag = {
      isDragging: false,
      item,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };
  };

  #onPointerMove = (event: PointerEvent) => {
    const drag = this.#drag;

    if (drag?.pointerId !== event.pointerId) {
      return;
    }

    // Far enough to be a drag rather than a shaky click.
    if (
      !drag.isDragging &&
      Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4
    ) {
      return;
    }

    if (!drag.isDragging) {
      drag.isDragging = true;
      drag.item.privateSetGrabbed(true);
      this.#items.activeItem = drag.item;

      // On the tree, which is never moved, rather than the Tree Item.
      this.#treeElementRef.value?.setPointerCapture(event.pointerId);
    }

    drag.drop?.item.privateSetDropTarget(null);
    drag.drop = this.#dropAt(drag.item, event.clientY);
    drag.drop?.item.privateSetDropTarget(drag.drop.position);
  };

  // A press that didn't move far enough to be a drag.
  #onPointerUp = () => {
    if (!this.#drag?.isDragging) {
      this.#drag = undefined;
    }
  };

  #onSelectedChange = (event: Event) => {
    if (
      !this.multiple &&
      event.target instanceof TreeItem &&
      event.target.selected &&
      this.items.includes(event.target)
    ) {
      this.#selectOnly(event.target);
    }
  };

  // Where a dragged Tree Item would go, from the label the pointer is over.
  // Its top quarter is before, its bottom quarter after, and its middle
  // inside. Nowhere inside the dragged Tree Item itself, or inside one that's
  // disabled.
  #dropAt(dragged: TreeItem, y: number): Drop | undefined {
    for (const item of this.#items.items) {
      const rect = item.privateLabel?.getBoundingClientRect();

      if (!rect || y < rect.top || y >= rect.bottom || dragged.contains(item)) {
        continue;
      }

      const fraction = (y - rect.top) / rect.height;

      if (fraction < 0.25) {
        return { item, position: 'before' };
      }

      // Below an expanded Tree Item's label is its first child.
      if (fraction >= 0.75) {
        const first = item.expanded ? item.items.at(0) : undefined;

        return first
          ? { item: first, position: 'before' }
          : { item, position: 'after' };
      }

      return item.disabled ? undefined : { item, position: 'inside' };
    }

    return undefined;
  }

  // Drops what's dragged, or puts it back when `isDropped` is `false`.
  #endDrag(isDropped: boolean) {
    const drag = this.#drag;

    this.#drag = undefined;

    if (!drag?.isDragging) {
      return;
    }

    this.#isDragged = true;
    drag.item.privateSetGrabbed(false);
    drag.drop?.item.privateSetDropTarget(null);

    // Released after it's cleared, so "lostpointercapture" has nothing left
    // to drop.
    if (this.#treeElementRef.value?.hasPointerCapture(drag.pointerId)) {
      this.#treeElementRef.value.releasePointerCapture(drag.pointerId);
    }

    if (isDropped && drag.drop) {
      this.#move(drag.item, drag.drop);
    }
  }

  // The Tree Items at its level, it included: its parent's children, or the
  // top-level ones.
  #expandSiblings(item: TreeItem) {
    for (const sibling of this.#siblingsOf(item)) {
      if (sibling.privateIsParent) {
        sibling.expanded = true;
      }
    }
  }

  // Depth-first, descending into the Tree Items `isDescended` says to.
  #flatten(
    items: TreeItem[],
    isDescended: (item: TreeItem) => boolean,
  ): TreeItem[] {
    return items.flatMap((item) => [
      item,
      ...(isDescended(item) ? this.#flatten(item.items, isDescended) : []),
    ]);
  }

  // The innermost, since an event on a child is also an event on its parents.
  #itemOf(event: Event) {
    return event
      .composedPath()
      .find((target): target is TreeItem => target instanceof TreeItem);
  }

  // Where the keys that move the active Tree Item move it, keyed by key. Up
  // and Down go past a sibling. Right goes inside the sibling above, as its
  // last child, and Left after its parent, swapped where the tree is right to
  // left. Nowhere when there's no such sibling or parent.
  #keyboardDrops(active: TreeItem): Record<string, Drop | undefined> {
    const siblings = this.#siblingsOf(active);
    const index = siblings.indexOf(active);
    const previous = siblings.slice(0, index).at(-1);
    const next = siblings[index + 1];
    const parent = active.parentElement;
    const isRtl = getComputedStyle(this).direction === 'rtl';

    return {
      ArrowDown: next && { item: next, position: 'after' },
      ArrowUp: previous && { item: previous, position: 'before' },
      [isRtl ? 'ArrowLeft' : 'ArrowRight']:
        previous && !previous.disabled
          ? { item: previous, position: 'inside' }
          : undefined,
      [isRtl ? 'ArrowRight' : 'ArrowLeft']:
        parent instanceof TreeItem
          ? { item: parent, position: 'after' }
          : undefined,
    };
  }

  // Moves the Tree Item in the DOM, and expands what it's moved inside, so it
  // can still be seen. Nothing's dispatched or announced when it ends up where
  // it was.
  #move(item: TreeItem, { item: target, position }: Drop) {
    const placeOf = () => [
      item.parentElement,
      this.#siblingsOf(item).indexOf(item),
    ];

    const [parentBefore, indexBefore] = placeOf();

    if (position === 'before') {
      target.before(item);
    } else if (position === 'after') {
      target.after(item);
    } else {
      target.append(item);
      target.expanded = true;
    }

    const [parent, index] = placeOf();

    if (parent === parentBefore && index === indexBefore) {
      return;
    }

    this.requestUpdate();
    item.privateDispatchMove();

    const siblings = this.#siblingsOf(item);

    announce(
      this.movedLabel(
        item.text,
        parent instanceof TreeItem ? parent.text : null,
        siblings.indexOf(item) + 1,
        siblings.length,
      ),
      { source: this },
    );
  }

  // Where the Tree Items that aren't rendered would be, while `virtual`.
  // Hidden from the accessibility tree, which has room only for Tree Items in
  // a tree.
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

  // What the user's Enter, Space and clicks do. "change" is only for the
  // user's selections.
  #select(item: TreeItem) {
    this.#anchor = item;

    if (item.selected) {
      return;
    }

    this.#selectOnly(item);
    this.dispatchChange();
  }

  // Every one that can be selected, at every depth, or none when they all
  // are.
  #selectAll() {
    const enabled = this.items.filter((item) => this.isSelectable(item));
    const isAllSelected = enabled.every(({ selected }) => selected);

    for (const item of enabled) {
      item.selected = !isAllSelected;
    }

    this.dispatchChange();
  }

  // One at a time, at every depth.
  #selectOnly(selected: TreeItem) {
    selected.selected = true;

    for (const item of this.items) {
      if (item !== selected) {
        item.selected = false;
      }
    }
  }

  // Every Tree Item that can be seen from one to the other, both included,
  // adding to what's selected. From only `to` when `from` can't be seen.
  #selectRange(from: TreeItem, to: TreeItem) {
    const navigable = this.#items.navigableItems;
    const end = navigable.indexOf(to);
    const start = navigable.includes(from) ? navigable.indexOf(from) : end;

    const range = navigable
      .slice(Math.min(start, end), Math.max(start, end) + 1)
      .filter((item) => this.isSelectable(item));

    const isChange = range.some(({ selected }) => !selected);

    for (const item of range) {
      item.selected = true;
    }

    if (isChange) {
      this.dispatchChange();
    }
  }

  // The Tree Items at its level, it included: its parent's children, or the
  // top-level ones.
  #siblingsOf(item: TreeItem) {
    return item.parentElement instanceof TreeItem
      ? item.parentElement.items
      : this.#topLevelItems;
  }

  // What the user's Enter, Space and clicks do when `multiple`.
  #toggle(item: TreeItem) {
    item.selected = !item.selected;

    if (item.selected) {
      this.#anchor = item;
    }

    this.dispatchChange();
  }

  // A Tree Item that isn't rendered is still laid out, without its label,
  // while one of its children is, since they're inside it. Children first, so
  // each Tree Item knows about its children before it's looked at.
  #updateHidden() {
    const kept = new Set<Element | null>();

    for (const item of this.#allItems.toReversed()) {
      const isKept = item.privateRendering !== 'unrendered' || kept.has(item);

      if (isKept) {
        kept.add(item.parentElement);
      }

      item.privateSetHidden(!isKept);
    }
  }
}
