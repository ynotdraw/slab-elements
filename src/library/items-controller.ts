import { type ReactiveController, type ReactiveControllerHost } from 'lit';
import announce from './announce.js';
import { activeItemStrings, stringsFor } from './strings.js';

export type ItemsControllerHost = ReactiveControllerHost &
  HTMLElement & { renderRoot: HTMLElement | DocumentFragment };

/**
 * What an item needs for the controller to move through it: an Option, or a
 * Menu's Menu Item.
 */
export interface Item extends HTMLElement {
  disabled: boolean;

  /**
   * What typeahead matches against.
   */
  readonly text: string;

  /**
   * Sets its `:state(active)`. Only the controller calls it.
   */
  privateSetActive(isActive: boolean): void;
}

export interface ItemsControllerConfig<T extends Item> {
  /**
   * The element that has focus and so carries `aria-activedescendant`, once
   * it's rendered. A host that focuses its items instead, such as Grid List,
   * leaves it out.
   */
  activeDescendantElement?: () => HTMLElement | undefined;

  /**
   * Whether `aria-activedescendant` is set at all. A Select's isn't while it's
   * closed, when the Options can't be seen.
   */
  isActiveDescendantShown?: () => boolean;

  /**
   * Whether an item is shown. One that isn't can't be active and is skipped
   * by movement and typeahead, which is how a Combobox's filtering hides
   * Options from the arrow keys.
   */
  isShown?: (item: T) => boolean;

  /**
   * The class of an element that groups items, such as a Menu Group. The items
   * in a group that's assigned to `slot` count as the host's own. A group
   * dispatches "private-group-change" when its items change, since its
   * "slotchange" doesn't leave its own shadow root.
   */
  groupClass?: abstract new (...arguments_: never[]) => HTMLElement;

  /**
   * The class the items are found by, so a renamed subclass still counts.
   */
  itemClass: abstract new (...arguments_: never[]) => T;

  /**
   * The item an assigned element stands for when it isn't an item itself,
   * such as the Menu Item that opens a Menu's submenu.
   */
  itemOf?: (element: Element) => Element | undefined;

  /**
   * The items, when they aren't simply what's assigned to `slot`, such as a
   * Tree's, which are every item that can be seen at every depth.
   */
  items?: () => T[];

  /**
   * Called when the items may have changed, so the host can derive what it
   * needs from them again and render.
   */
  onChange: () => void;

  /**
   * Scrolls an item into view when it becomes active, in place of its own
   * `scrollIntoView()`. A virtualized host renders it first.
   */
  scrollIntoView?: (item: T) => void;

  /**
   * The slot the items are assigned to. Items are found among what's assigned
   * to it, so ones slotted through from further out count too. Until there's a
   * slot, the host's own children are used.
   */
  slot: () => HTMLSlotElement | undefined;
}

/**
 * What a host whose focus stays put while the user moves through its items
 * needs: finding the items, the active one, moving through them, and
 * typeahead. `OptionsController` adds selection to it for Listbox, Select and
 * Combobox, and Menu and Tree use it as it is.
 *
 * It leaves out which key does what. That's where hosts differ, so each maps
 * keys to these methods itself.
 *
 * The active item is pointed at with `aria-activedescendant` on the element
 * the host says has focus, and it's never focused itself. A host that would
 * rather move focus, with a roving `tabindex`, as Grid List does, leaves out
 * `activeDescendantElement` and focuses `activeItem` itself after each move.
 * Movement and typeahead don't depend on how the active item is shown.
 */
export default class ItemsController<
  T extends Item,
> implements ReactiveController {
  // Whether the host has updated once, before which the items may not all be
  // there.
  protected hasUpdated = false;

  // Whether items have connected since the last `settle()`, which is still to
  // run for them.
  protected isSettlePending = false;

  /**
   * The item the user is on. Only one of the host's shown items can be.
   */
  get activeItem(): T | null {
    return this.#activeItem;
  }

  set activeItem(item: T | null) {
    const active = item && this.#isActiveable(item) ? item : null;

    this.#activeItem?.privateSetActive(false);
    this.#activeItem = active;

    active?.privateSetActive(true);

    if (active) {
      if (this.#config.scrollIntoView) {
        this.#config.scrollIntoView(active);
      } else {
        active.scrollIntoView({ block: 'nearest' });
      }
    }

    this.#updateActiveDescendant();
  }

  /**
   * Whether the user is part-way through typing an item's text, during which
   * Space is part of what's typed.
   */
  get isTyping(): boolean {
    return this.#search !== '';
  }

  // Found by class rather than by tag name, so a renamed subclass still
  // counts. Assigned elements rather than a query, so an item inside another
  // item, or inside another component, doesn't.
  get items(): T[] {
    if (this.#config.items) {
      return this.#config.items();
    }

    const elements = this.#assignedElements.flatMap((element) => {
      const { groupClass } = this.#config;

      if (groupClass && element instanceof groupClass) {
        return [...element.children];
      }

      return [this.#config.itemOf?.(element) ?? element];
    });

    return elements.filter((element): element is T => {
      return element instanceof this.#config.itemClass;
    });
  }

  /**
   * Shown and enabled, so movement and typeahead can land on them.
   */
  get navigableItems(): T[] {
    return this.items.filter((item) => {
      return !item.disabled && this.#isShown(item);
    });
  }

  /**
   * Announces the active item again in WebKit, for a change to its state that
   * screenreaders aren't told about otherwise, such as a Tree Item expanding.
   */
  announceActiveItem(): void {
    this.#announcedItem = null;
    this.#updateActiveDescendant();
  }

  /**
   * Moves to the first navigable item, and returns where it ended up.
   */
  first(): T | null {
    return this.#moveTo(this.navigableItems.at(0));
  }

  // Never removed. Adding the same listener again is a no-op, so connecting
  // again doesn't double them up, and an item's events reach its host whether
  // or not the host is connected.
  hostConnected() {
    this.#host.addEventListener('private-connected', this.#onConnected);
    this.#host.addEventListener('private-disabled-change', this.#onDisabled);

    if (this.#config.groupClass) {
      this.#host.addEventListener('private-group-change', this.#onGroupChange);
    }

    // "slotchange" doesn't leave the shadow root, so it's heard there.
    this.#host.renderRoot.addEventListener('slotchange', this.#onSlotChange);
  }

  hostUpdated() {
    if (!this.hasUpdated) {
      this.hasUpdated = true;
      this.settle();
    }

    // One that's been removed or hidden can't be pointed at.
    if (this.#activeItem && !this.#isActiveable(this.#activeItem)) {
      this.activeItem = null;
    }

    this.#updateActiveDescendant();
  }

  // Whether an event came from one of the host's own items, rather than from
  // one nested inside an item or inside another component.
  protected isOwn(event: Event): event is Event & { target: T } {
    const { target } = event;
    const isItem = target instanceof this.#config.itemClass;

    // Found from where the item is slotted when it can be, rather than by
    // searching every item. Each of thousands of items announces itself as
    // it connects, and searching each time would take as long as all of
    // them squared. Items that aren't simply what's slotted are searched.
    if (!isItem || this.#config.items) {
      return isItem && this.items.includes(target);
    }

    const { groupClass } = this.#config;
    const parent = target.parentElement;
    const isGrouped = Boolean(groupClass && parent instanceof groupClass);

    // A group's own slot is in its shadow root, so it's the group that's
    // assigned to the host's slot.
    const element = isGrouped ? parent : target;
    const slot = this.#config.slot();

    // Until there's a slot, the items are the host's children.
    if (!slot) {
      return element?.parentElement === this.#host;
    }

    let assigned = element?.assignedSlot;

    while (assigned && assigned !== slot) {
      assigned = assigned.assignedSlot;
    }

    return assigned === slot;
  }

  /**
   * Moves to the last navigable item, and returns where it ended up.
   */
  last(): T | null {
    return this.#moveTo(this.navigableItems.at(-1));
  }

  /**
   * Moves to the navigable item after the active one, or to the first when
   * none is active, stopping at the end. Returns where it ended up.
   */
  next(): T | null {
    const navigable = this.navigableItems;
    const index = this.#indexIn(navigable);

    return this.#moveTo(navigable.at(index + 1) ?? navigable.at(-1));
  }

  /**
   * Moves to the navigable item before the active one, or to the last when
   * none is active, stopping at the start. Returns where it ended up.
   */
  previous(): T | null {
    const navigable = this.navigableItems;
    const index = this.#indexIn(navigable);

    return this.#moveTo(
      navigable.at(index === -1 ? -1 : Math.max(index - 1, 0)),
    );
  }

  // What an item's own events call in place of `onChange`, once for all of
  // those dispatched in the same task. Each of thousands of items dispatches
  // a few as it first updates, and the host deriving everything from every
  // item for each of them would take as long as all of them squared.
  protected scheduleChange() {
    if (this.#isChangePending) {
      return;
    }

    this.#isChangePending = true;

    queueMicrotask(() => {
      this.#isChangePending = false;
      this.#config.onChange();
    });
  }

  // Run once the items are there, and again whenever they change. A subclass
  // that derives more from the items does it here, before calling this.
  protected settle() {
    this.#config.onChange();
  }

  /**
   * Adds a character to what's being typed and moves to the next navigable
   * item whose text starts with it, wrapping. Typing one letter over and over
   * moves through the items that start with it. What's typed is forgotten
   * after a half-second pause, the one the APG's examples use. Returns the
   * item it moved to, if any.
   */
  typeahead(key: string): T | null {
    clearTimeout(this.#searchTimeout);

    this.#searchTimeout = setTimeout(() => {
      this.#search = '';
    }, 500);

    this.#search += key.toLowerCase();

    const isRepeated = [...this.#search].every((character) => {
      return character === this.#search.at(0);
    });

    const query = isRepeated ? key.toLowerCase() : this.#search;
    const navigable = this.navigableItems;
    const index = this.#indexIn(navigable);

    // From the item after the active one when moving through, and from the
    // active one when typing more of its name, so it stays put.
    const start = isRepeated ? index + 1 : Math.max(index, 0);

    const match = [
      ...navigable.slice(start),
      ...navigable.slice(0, start),
    ].find(({ text }) => text.toLowerCase().startsWith(query));

    return match ? this.#moveTo(match) : null;
  }

  constructor(host: ItemsControllerHost, config: ItemsControllerConfig<T>) {
    this.#host = host;
    this.#config = config;
    host.addController(this);
  }

  #activeItem: T | null = null;

  // The item last announced in WebKit, so it isn't announced again on every
  // update.
  #announcedItem: T | null = null;

  #config: ItemsControllerConfig<T>;

  #host: ItemsControllerHost;

  #isChangePending = false;

  #search = '';

  #searchTimeout?: ReturnType<typeof setTimeout>;

  // Settled once for every item that connects in the same task, rather than
  // once for each, which for thousands of items is thousands of times over
  // all of them.
  #onConnected = (event: Event) => {
    if (!this.isOwn(event) || this.isSettlePending) {
      return;
    }

    this.isSettlePending = true;

    queueMicrotask(() => {
      this.isSettlePending = false;
      this.settle();
    });
  };

  #onDisabled = (event: Event) => {
    if (!this.isOwn(event)) {
      return;
    }

    // A disabled item can't be the active one, so the user isn't left on
    // something they can't choose.
    if (event.target === this.#activeItem && event.target.disabled) {
      this.activeItem = null;
    }

    this.scheduleChange();
  };

  // Only listened for when there's a `groupClass`. A group that isn't one of
  // the host's own, such as one in a nested Menu, is left to its own host.
  #onGroupChange = (event: Event) => {
    // Bubbled from a group, so the target is always an element.
    if (this.#assignedElements.includes(event.target as Element)) {
      this.#onItemsChange();
    }
  };

  #onSlotChange = (event: Event) => {
    if (event.target === this.#config.slot()) {
      this.#onItemsChange();
    }
  };

  get #assignedElements() {
    const slot = this.#config.slot();

    return slot
      ? slot.assignedElements({ flatten: true })
      : [...this.#host.children];
  }

  #indexIn(items: T[]) {
    return this.#activeItem ? items.indexOf(this.#activeItem) : -1;
  }

  #isActiveable(item: T) {
    return this.items.includes(item) && this.#isShown(item);
  }

  #isShown(item: T) {
    return this.#config.isShown?.(item) ?? true;
  }

  #moveTo(item: T | undefined) {
    if (item) {
      this.activeItem = item;
    }

    return this.#activeItem;
  }

  #onItemsChange() {
    if (this.#activeItem && !this.items.includes(this.#activeItem)) {
      this.activeItem = null;
    }

    this.settle();
  }

  // Set as an element rather than as an ID. An IDREF resolves in the tree it's
  // in, and the items are in the light DOM while the element with focus is in
  // the shadow root. An element reference may point out of a shadow root into
  // the tree around it, which is where the items are.
  //
  // Safari doesn't pass an element reference in `aria-activedescendant` on to
  // VoiceOver, so moving through the items is silent there. So in WebKit, the
  // item is announced as it becomes active, as React Aria does on Apple
  // devices. Only while the element has focus, since that's when the user is
  // the one moving.
  #updateActiveDescendant() {
    const element = this.#config.activeDescendantElement?.();

    if (element) {
      const isShown = this.#config.isActiveDescendantShown?.() ?? true;
      const item = isShown ? this.#activeItem : null;

      element.ariaActiveDescendantElement = item;

      const isFocused = element.matches(':focus');

      // Once it's hidden or loses focus, the item is announced again when it
      // comes back. In between, an item that's briefly none, such as while a
      // Command Palette filters, isn't announced twice.
      if (!isShown || !isFocused) {
        this.#announcedItem = null;
      }

      if (item && item !== this.#announcedItem && isFocused && isWebKit()) {
        const { selected } = item as Partial<{ selected: boolean }>;
        const expanded = item.getAttribute('aria-expanded');

        announce(
          stringsFor(this.#host, activeItemStrings).activeItem(item.text, {
            checked: item.getAttribute('aria-checked') === 'true',
            expanded: expanded === null ? undefined : expanded === 'true',
            selected: selected === true,
          }),
          // From the document, since VoiceOver doesn't speak `ariaNotify()`
          // from an element in a focused listbox.
          { notifier: document, source: this.#host },
        );

        this.#announcedItem = item;
      }
    }
  }
}

// Every browser on iOS is WebKit. On macOS, Chromium's user agent says
// "AppleWebKit" too, but also "Chrome/", and it passes the reference on.
function isWebKit() {
  const { userAgent } = navigator;
  return userAgent.includes('AppleWebKit') && !userAgent.includes('Chrome/');
}
