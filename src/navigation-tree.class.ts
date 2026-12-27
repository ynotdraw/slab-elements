import { html, type CSSResultGroup, type CSSResultOrNative } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import LitElement from './library/lit-element.js';
import { MutationObserver } from './library/browser-classes.js';
import slab from './library/version.js';
import ListItemSlots from './library/list-item-slots.js';
import required from './library/required.js';
import NavigationTreeItem from './navigation-tree.item.class.js';
import styles from './navigation-tree.styles.js';

/**
 * A Navigation Tree with no visual styles: a sidebar's navigation, as a
 * `<nav>` around a `<ul>` of Navigation Tree Items, each a link with a button
 * that shows and hides the links nested in it.
 *
 * It's the APG's disclosure navigation, not a `[role=tree]`. A tree is for
 * picking items, like files, and tells a screenreader user to expect only the
 * arrow keys. Here the links are links, the buttons are buttons with
 * `aria-expanded`, the lists are lists, and Tab goes through all of them in
 * order.
 *
 * The arrow keys are a shortcut on top of Tab. Up and Down move from row to
 * row through the items that can be seen, and Home and End go to the first
 * and last. Right expands a collapsed item, or moves to the first child of an
 * expanded one, and Left collapses an expanded item, or moves to the one it's
 * in. In a right-to-left page, Left and Right swap.
 *
 * Mark the item for the current page `current`. Its link gets
 * `aria-current="page"`, the items it's in are expanded, and they match
 * `:state(current-ancestor)`.
 *
 * @attr {string} label - Names the navigation.
 *
 * @slot {NavigationTreeItem} - The Navigation Tree Items, each in an `<li>` of its own
 *
 * @csspart item - Each item's list item
 * @csspart list - The items
 * @csspart nav - The navigation
 *
 * @readonly
 * @prop {NavigationTreeItem[]} items - Its top-level Navigation Tree Items, in order.
 */
export default class NavigationTree extends LitElement {
  /**
   * Names the navigation.
   */
  @property({ reflect: true })
  @required
  label?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * Its top-level Navigation Tree Items, in order.
   *
   * @readonly
   */
  get items(): NavigationTreeItem[] {
    return [...this.children].filter(
      (element) => element instanceof NavigationTreeItem,
    );
  }

  override connectedCallback() {
    super.connectedCallback();

    // Every level, since an item added to or removed from one deep in the
    // tree can change which items the current one is in.
    this.#observer.observe(this, { childList: true, subtree: true });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer.disconnect();
  }

  override firstUpdated() {
    // Items whose definition loads before Navigation Tree's have already said
    // they're current, with nothing to hear it.
    for (const item of this.#allItems) {
      if (item.current) {
        this.#reveal(item);
      }
    }

    this.#updateAncestors();
  }

  override render() {
    return html`<nav aria-label=${ifDefined(this.label)} part="nav">
      <!-- The navigation -->
      <ul part="list">
        <!-- The items -->
        ${repeat(
          this.#listItemSlots.names,
          (name) => name,
          (name) =>
            html`<li part="item">
              <!-- Each item's list item -->
              <slot name=${name}>
                <!--
                  One of the items, put here by Navigation Tree
                  @type {NavigationTreeItem}
                  @ignore
                -->
              </slot>
            </li>`,
        )}
      </ul>

      <!-- Hears elements added without a slot, so they can be given one -->
      <slot @slotchange=${this.#listItemSlots.assign}>
        <!--
          The Navigation Tree Items, each in an \`<li>\` of its own
          @type {NavigationTreeItem}
        -->
      </slot>
    </nav>`;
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

    // On the host rather than in the template, so the items' first
    // "private-current-change", which can come before this first renders,
    // isn't missed.
    this.addEventListener('keydown', this.#onKeydown);
    this.addEventListener('private-current-change', this.#onCurrentChange);
  }

  #listItemSlots = new ListItemSlots(this);

  #observer = new MutationObserver(() => {
    this.#updateAncestors();
  });

  // Every item in it, at every level, in order.
  get #allItems(): NavigationTreeItem[] {
    const walk = (items: NavigationTreeItem[]): NavigationTreeItem[] =>
      items.flatMap((item) => [item, ...walk(item.items)]);

    return walk(this.items);
  }

  // The items that can be seen and focused, in order: the top-level ones,
  // and the children of expanded ones, that have a link or are a button.
  get #rows(): NavigationTreeItem[] {
    const walk = (items: NavigationTreeItem[]): NavigationTreeItem[] =>
      items.flatMap((item) => [
        item,
        ...(item.expanded ? walk(item.items) : []),
      ]);

    return walk(this.items).filter((item) => item.privateFocusTarget);
  }

  #onCurrentChange = (event: Event) => {
    const changed = event.target as NavigationTreeItem;

    if (changed.current) {
      this.#reveal(changed);
    }

    this.#updateAncestors();
  };

  // Only from an item's link or button. The item's own keys are its own.
  #onKeydown = (event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return;
    }

    const path = event.composedPath();

    const item = path.find(
      (target): target is NavigationTreeItem =>
        target instanceof NavigationTreeItem,
    );

    // A link or button in its shadow root, which is all that's focusable
    // there, rather than something a design put in its label.
    if ((path[0] as Node).getRootNode() !== item?.renderRoot) {
      return;
    }

    const isRtl = getComputedStyle(this).direction === 'rtl';
    const expandKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const collapseKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
    const rows = this.#rows;
    const index = rows.indexOf(item);
    let next: NavigationTreeItem | undefined;

    switch (event.key) {
      case 'ArrowDown': {
        next = rows[index + 1];
        break;
      }
      case 'ArrowUp': {
        next = rows[index - 1];
        break;
      }
      case 'Home': {
        next = rows[0];
        break;
      }
      case 'End': {
        next = rows.at(-1);
        break;
      }
      case expandKey: {
        if (!item.privateIsParent) {
          return;
        }

        if (item.expanded) {
          next = item.items.find((child) => rows.includes(child));
        } else {
          item.expanded = true;
        }

        break;
      }
      case collapseKey: {
        if (item.privateIsParent && item.expanded) {
          item.expanded = false;
        } else if (item.parentElement instanceof NavigationTreeItem) {
          next = item.parentElement;
        } else {
          return;
        }

        break;
      }

      default: {
        return;
      }
    }

    event.preventDefault(); // Prevent page scroll
    next?.focus();
  };

  // Expands what an item is in, so it can be seen.
  #reveal(item: NavigationTreeItem) {
    let parent = item.parentElement;

    while (parent instanceof NavigationTreeItem) {
      parent.expanded = true;
      parent = parent.parentElement;
    }
  }

  // Marks the items a current one is in.
  #updateAncestors() {
    const ancestors = new Set<NavigationTreeItem>();

    for (const item of this.#allItems) {
      if (item.current) {
        let parent = item.parentElement;

        while (parent instanceof NavigationTreeItem) {
          ancestors.add(parent);
          parent = parent.parentElement;
        }
      }
    }

    for (const item of this.#allItems) {
      item.privateSetCurrentAncestor(ancestors.has(item));
    }
  }
}
