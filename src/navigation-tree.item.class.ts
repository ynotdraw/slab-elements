import {
  html,
  nothing,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property } from 'lit/decorators.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import LitElement from './library/lit-element.js';
import { MutationObserver } from './library/browser-classes.js';
import slab from './library/version.js';
import ListItemSlots from './library/list-item-slots.js';
import styles from './navigation-tree.item.styles.js';

/**
 * A Navigation Tree Item with no visual styles: a link, and, when it has
 * Navigation Tree Items of its own, a button that shows and hides them. It's
 * the APG's disclosure navigation. The link is a link, the button is a button
 * with `aria-expanded`, and its children are links in a nested list.
 *
 * Give it an `href` and it's a link to that page, with a button beside it
 * when it has children. Leave `href` off and it's only a heading for its
 * children: the button is its label, as a `<summary>` is, so clicking the
 * label shows and hides them.
 *
 * The button beside a link is named by the item's text, so a screenreader
 * reads "Components, link" and then "Components, button, collapsed". It shows
 * a marker, ▸ or ▾, which an icon slotted into `toggle-icon` replaces.
 *
 * Navigation Tree Items nested in it are its children, each in an `<li>` of
 * its own, in a `<ul>` that's `display: none` while it's collapsed. Anything
 * else in it is its label.
 *
 * It sets `:state(current)` while it's `current`, and its Navigation Tree sets
 * `:state(current-ancestor)` on the items the current one is in. It sets
 * `:state(expanded)`, and `:state(parent)` when it has children.
 *
 * @attr {boolean} [current=false] - It's the page the user is on, so its link has `aria-current="page"`. Setting it expands the items it's in, so it can be seen.
 * @attr {boolean} [expanded=false] - Whether its children are shown, when it has any.
 * @attr {string} [href] - The URL its link goes to, as a native link's `href`. Without one, it's a heading for its children, and its label is the button that shows and hides them.
 * @attr {string} [target] - Where its link opens, as a native link's `target`.
 *
 * @slot {Element | string} - The label, plus anything else a design puts in it, such as an icon
 * @slot {Element} [toggle-icon] - An icon to show in the button that shows and hides its children, in place of its marker. The button is still named by the item's text.
 *
 * @csspart group - Its children
 * @csspart item - Each child's list item
 * @csspart label - The label, when it has no link and no children
 * @csspart link - The link, when it has an href
 * @csspart marker - The marker in the button, ▸ while collapsed and ▾ while expanded, or the icon slotted in its place
 * @csspart row - The link or label, and the button that shows and hides its children
 * @csspart toggle - The button that shows and hides its children. When it has no link, the label is in it.
 *
 * @cssstate current - While it's `current`, the page the user is on.
 * @cssstate current-ancestor - While the current item is one of its children, or in one of them, whether it's expanded or not.
 * @cssstate expanded - While it's expanded, showing its children.
 * @cssstate parent - While it has children.
 *
 * @fires {ToggleEvent} toggle - When it expands or collapses, as a `ToggleEvent` with `oldState` and `newState`, as a native `<details>` does. It bubbles, so its Navigation Tree hears it.
 *
 * @readonly
 * @prop {NavigationTreeItem[]} items - Its children.
 *
 * @readonly
 * @prop {string} text - Its own text, without its children's: what names the button beside its link.
 */
export default class NavigationTreeItem extends LitElement {
  /**
   * It's the page the user is on, so its link has `aria-current="page"`.
   * Setting it expands the items it's in, so it can be seen.
   */
  @property({ reflect: true, type: Boolean })
  current = false;

  /**
   * Whether its children are shown, when it has any.
   */
  @property({ reflect: true, type: Boolean })
  expanded = false;

  /**
   * The URL its link goes to, as a native link's `href`. Without one, it's a
   * heading for its children, and its label is the button that shows and
   * hides them.
   */
  @property({ reflect: true })
  href?: string;

  /**
   * Where its link opens, as a native link's `target`.
   */
  @property({ reflect: true })
  target?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * Its children.
   *
   * @readonly
   */
  get items(): NavigationTreeItem[] {
    return [...this.children].filter(
      (element) => element instanceof NavigationTreeItem,
    );
  }

  /**
   * Its own text, without its children's: what names the button beside its
   * link.
   *
   * @readonly
   */
  get text(): string {
    // Its own text rather than `textContent`, which would include its
    // children's. Not its comments', such as the markers a template leaves,
    // or what's in its other slots, such as `toggle-icon`.
    return [...this.childNodes]
      .filter(
        (node) =>
          !(node instanceof NavigationTreeItem) &&
          !(node instanceof Element && node.slot) &&
          node.nodeType !== Node.COMMENT_NODE,
      )
      .map(({ textContent }) => textContent)
      .join('')
      .replaceAll(/\s+/g, ' ')
      .trim();
  }

  override connectedCallback() {
    super.connectedCallback();

    // Its parent gave its children slots when it connected, which may have
    // been before this was upgraded and could be told apart from its label.
    if (this.parentElement instanceof NavigationTreeItem) {
      this.parentElement.privateAssignSlots();
    }

    // Text that changes in place, such as a framework's, changes nothing its
    // slots would hear.
    this.#observer.observe(this, {
      characterData: true,
      childList: true,
      subtree: true,
    });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer.disconnect();
  }

  override focus(options?: FocusOptions) {
    this.privateFocusTarget?.focus(options);
  }

  // Private because it's only meant for a Navigation Tree Item it's in.
  privateAssignSlots() {
    this.#listItemSlots.assign();
  }

  // Private because it's only meant for its Navigation Tree, which moves
  // focus from row to row. Its link, or the button that's its label. Undefined
  // when it's only a label, which there's nothing to focus on.
  get privateFocusTarget(): HTMLElement | undefined {
    return this.href === undefined
      ? this.#toggleElementRef.value
      : this.#linkElementRef.value;
  }

  // Private for the same reason. Whether it has children.
  get privateIsParent(): boolean {
    return this.items.length > 0;
  }

  // Private because it's only meant to be called by its Navigation Tree.
  privateSetCurrentAncestor(isCurrentAncestor: boolean) {
    this.#setState('current-ancestor', isCurrentAncestor);
  }

  override render() {
    const isParent = this.privateIsParent;
    const { href } = this;

    // One template rather than pieces put together, so the parts and slots
    // in each branch are read into the manifest. The label and the marker
    // appear in more than one branch, and only one branch is rendered.
    return html`<div part="row">
        <!-- The link or label, and the button that shows and hides its children -->
        ${
          href === undefined
            ? isParent
              ? html`<button
                  aria-controls="group"
                  aria-expanded=${this.expanded ? 'true' : 'false'}
                  part="toggle"
                  type="button"
                  @click=${this.#onToggleClick}
                  ${ref(this.#toggleElementRef)}
                >
                  <!-- The button that shows and hides its children. When it has no link, the label is in it. -->
                  <slot @slotchange=${this.#onLabelSlotChange}>
                    <!--
                      The label, plus anything else a design puts in it, such as an icon
                      @type {Element | string}
                    -->
                  </slot>
                  <span aria-hidden="true" part="marker">
                    <!-- The marker in the button, ▸ while collapsed and ▾ while expanded, or the icon slotted in its place -->
                    <slot name="toggle-icon">
                      <!--
                        An icon to show in the button that shows and hides its children, in place of its marker. The button is still named by the item's text.
                        @type {Element}
                      -->
                      ${this.expanded ? '▾' : '▸'}
                    </slot>
                  </span>
                </button>`
              : html`<span part="label">
                  <!-- The label, when it has no link and no children -->
                  <slot @slotchange=${this.#onLabelSlotChange}>
                    <!-- @type {Element | string} -->
                  </slot>
                </span>`
            : html`<a
                  aria-current=${this.current ? 'page' : 'false'}
                  href=${href}
                  part="link"
                  target=${ifDefined(this.target)}
                  ${ref(this.#linkElementRef)}
                >
                  <!-- The link, when it has an href -->
                  <slot @slotchange=${this.#onLabelSlotChange}>
                    <!-- @type {Element | string} -->
                  </slot>
                </a>
                ${
                  isParent
                    ? // Named by the item's text, since the marker is hidden.
                      html`<button
                        aria-controls="group"
                        aria-expanded=${this.expanded ? 'true' : 'false'}
                        aria-label=${this.#text}
                        part="toggle"
                        type="button"
                        @click=${this.#onToggleClick}
                        ${ref(this.#toggleElementRef)}
                      >
                        <span aria-hidden="true" part="marker">
                          <slot name="toggle-icon">
                            <!-- @type {Element} -->
                            ${this.expanded ? '▾' : '▸'}
                          </slot>
                        </span>
                      </button>`
                    : nothing
                }`
        }
      </div>

      <!--
        An explicit "list", because Safari leaves a list without its role once
        a design sets "list-style: none" on it.
      -->
      <ul id="group" part="group" role=${isParent ? 'list' : 'none'}>
        <!-- Its children -->
        ${repeat(
          this.#listItemSlots.names,
          (name) => name,
          (name) =>
            html`<li part="item">
              <!-- Each child's list item -->
              <slot name=${name}>
                <!--
                  One of its children, put here by Navigation Tree Item
                  @type {NavigationTreeItem}
                  @ignore
                -->
              </slot>
            </li>`,
        )}
      </ul>`;
  }

  override updated(changes: PropertyValues<this>) {
    if (changes.has('current')) {
      this.#setState('current', this.current);

      // Its Navigation Tree marks the items it's in, and expands them.
      this.dispatchEvent(
        new Event('private-current-change', { bubbles: true }),
      );
    }

    // As a native `<details>` does, though not as it's first rendered.
    // Bubbles, as Slab's events do, so its Navigation Tree hears it.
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

    const isParent = this.privateIsParent;
    this.#setState('expanded', isParent && this.expanded);
    this.#setState('parent', isParent);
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
    this.#internals = this.attachInternals();
  }

  #internals: ElementInternals;

  #linkElementRef = createRef<HTMLAnchorElement>();

  #listItemSlots = new ListItemSlots(this, {
    isItem: (child) => child instanceof NavigationTreeItem,
  });

  #observer = new MutationObserver(() => {
    this.#updateText();
  });

  #text = '';

  #toggleElementRef = createRef<HTMLButtonElement>();

  #onLabelSlotChange = () => {
    this.#updateText();
  };

  #onToggleClick = () => {
    this.expanded = !this.expanded;
  };

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // Its text names the button beside its link, so the button follows it.
  #updateText() {
    if (this.#text !== this.text) {
      this.#text = this.text;
      this.requestUpdate();
    }
  }
}
