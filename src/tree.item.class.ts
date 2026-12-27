import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property } from 'lit/decorators.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { when } from 'lit/directives/when.js';
import LitElement from './library/lit-element.js';
import { MutationObserver } from './library/browser-classes.js';
import slab from './library/version.js';
import { type Rendering } from './library/virtualizer.js';
import styles from './tree.item.styles.js';

/**
 * A Tree Item with no visual styles. The host is the tree item, so style it
 * directly, and its label and nested Tree Items through its parts.
 *
 * Tree Items nested in it are its children. Each puts itself in its parent's
 * `item` slot, inside a `[role=group]` that's `display: none` while the parent
 * is collapsed.
 *
 * It's never focused. Focus stays on its Tree, which points at the active Tree
 * Item with `aria-activedescendant`.
 *
 * Its Tree sets `:state(active)`. It sets `:state(disabled)`,
 * `:state(expanded)`, `:state(parent)` when it has children, and
 * `:state(selected)` itself.
 *
 * @attr {boolean} [busy=false] - Its children are loading. A screenreader waits until it's unset, as `aria-busy` says, and the `loading` slot shows where its children go.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [expandable=false] - Shows it as having children before it has any, so it can be expanded and its children loaded then. Listen for "toggle".
 * @attr {boolean} [expanded=false] - Whether its children are shown, when it has any.
 * @attr {string} [label] - Names the Tree Item in place of its text, and is what typeahead matches against.
 * @attr {boolean} [selected=false] - Like Option's, the attribute is the default state and the property is the current one. Style `:state(selected)` rather than `[selected]`.
 * @attr {string} [value=''] - What a Tree Select submits for it: its label, or its text when it has no label, when not set. The same as an Option's.
 *
 * @slot {Element | string} - The label, plus anything else a design puts in a Tree Item
 * @slot {TreeItem} [item] - Its children. A nested Tree Item puts itself here.
 * @slot {Element | string} [loading] - Shown where its children go while it's `busy`, such as a spinner or “Loading…”. It's hidden from the accessibility tree, where `aria-busy` says it's loading.
 *
 * @csspart group - Its children
 * @csspart label - The label
 * @csspart loading - Around the `loading` slot, where its children go, while it's `busy`
 *
 * @cssstate active - While it's the active one, which the keyboard moves through while focus stays on its container.
 * @cssstate busy - While it's `busy`, loading its children.
 * @cssstate disabled - While it's disabled.
 * @cssstate drop-after - While a Tree Item is dragged over it and would be dropped after it.
 * @cssstate drop-before - While a Tree Item is dragged over it and would be dropped before it.
 * @cssstate drop-inside - While a Tree Item is dragged over it and would be dropped inside it, as its last child.
 * @cssstate expanded - While it's expanded, showing its children.
 * @cssstate grabbed - While it's dragged.
 * @cssstate parent - While it has child items, or is `expandable`.
 * @cssstate selected - While it's selected.
 *
 * @fires {Event} move - When the user moves it, by dragging it or with the keyboard, in a `reorderable` Tree. It's already where it was moved to, so its `parentElement` and its place among its siblings are where it is now.
 * @fires {ToggleEvent} toggle - When it expands or collapses, as a `ToggleEvent` with `oldState` and `newState`, as a native `<details>` does. It bubbles, so its Tree hears it. Load the children of one that's `expandable` here.
 *
 * @readonly
 * @prop {TreeItem[]} items - Its children.
 *
 * @readonly
 * @prop {string} text - What the user reads as the Tree Item's name: its label, or its own text when it has no label.
 */
export default class TreeItem extends LitElement {
  /**
   * Its children are loading. A screenreader waits until it's unset, as
   * `aria-busy` says, and the `loading` slot shows where its children go.
   */
  @property({ reflect: true, type: Boolean })
  busy = false;

  @property({ reflect: true, type: Boolean })
  disabled = false;

  /**
   * Shows it as having children before it has any, so it can be expanded and
   * its children loaded then. Listen for "toggle".
   */
  @property({ reflect: true, type: Boolean })
  expandable = false;

  /**
   * Whether its children are shown, when it has any.
   */
  @property({ reflect: true, type: Boolean })
  expanded = false;

  /**
   * Names the Tree Item in place of its text, and is what typeahead matches
   * against.
   */
  @property({ reflect: true })
  label?: string;

  /**
   * Like Option's, the attribute is the default state and the property is the
   * current one. Style `:state(selected)` rather than `[selected]`.
   */
  @property({ type: Boolean })
  selected = false;

  /**
   * What a Tree Select submits for it: its label, or its text when it has no
   * label, when not set. The same as an Option's.
   *
   * @default ''
   */
  @property()
  get value(): string {
    return this.#value ?? this.text;
  }

  set value(value: string | null | undefined) {
    this.#value = value ?? undefined;
  }

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * Its children.
   *
   * @readonly
   */
  get items(): TreeItem[] {
    return [...this.children].filter((element) => element instanceof TreeItem);
  }

  /**
   * What the user reads as the Tree Item's name: its label, or its own text
   * when it has no label.
   *
   * @readonly
   */
  get text(): string {
    // Its own text rather than `textContent`, which would include its
    // children's. Not its comments', such as the markers a template leaves,
    // or what's in its other slots, such as `loading`.
    const text =
      typeof this.label === 'string'
        ? this.label
        : [...this.childNodes]
            .filter(
              (node) =>
                !(node instanceof TreeItem) &&
                !(node instanceof Element && node.slot) &&
                node.nodeType !== Node.COMMENT_NODE,
            )
            .map(({ textContent }) => textContent)
            .join('');

    return text.replaceAll(/\s+/g, ' ').trim();
  }

  override connectedCallback() {
    super.connectedCallback();

    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    this.setAttribute('role', 'treeitem');

    // Set here so the consumer doesn't have to. Taken away again when it's
    // moved out to the top of its Tree, where it goes in the default slot.
    if (this.parentElement instanceof TreeItem && !this.slot) {
      this.slot = 'item';
    } else if (
      !(this.parentElement instanceof TreeItem) &&
      this.slot === 'item'
    ) {
      this.removeAttribute('slot');
    }
  }

  override firstUpdated() {
    // Announced rather than left to "slotchange" because a Tree Item whose
    // definition loads after its Tree's upgrades in place, and an upgrade
    // isn't a change to the Tree's child list.
    this.dispatchEvent(new Event('private-connected', { bubbles: true }));
  }

  // Private because it's only meant for its Tree. Whether it can be expanded:
  // whether it has children or is `expandable`.
  get privateIsParent(): boolean {
    return this.expandable || this.items.length > 0;
  }

  // Private because it's only meant for its Tree, which dispatches it once it's
  // moved the Tree Item, so it's the event's target.
  privateDispatchMove() {
    this.dispatchEvent(new Event('move', { bubbles: true, composed: true }));
  }

  // Private because it's only meant for its Tree, which finds where a dragged
  // Tree Item is over from the labels of the others.
  get privateLabel(): HTMLElement | undefined {
    return this.#labelElementRef.value;
  }

  // Private because it's only meant for its Tree, which keeps a Tree Item laid
  // out while it's `virtual` if it, or one of its children, is rendered.
  get privateRendering(): Rendering {
    return this.#rendering;
  }

  // Private because it's only meant to be called by ItemsController, which
  // keeps one active Tree Item at a time for a Tree.
  privateSetActive(isActive: boolean) {
    this.#setState('active', isActive);
  }

  // Private because it's only meant to be called by its Tree while it's
  // `reorderable`. Where a dragged Tree Item would go if it were dropped now.
  privateSetDropTarget(position: 'after' | 'before' | 'inside' | null) {
    this.#setState('drop-after', position === 'after');
    this.#setState('drop-before', position === 'before');
    this.#setState('drop-inside', position === 'inside');
  }

  // Private for the same reason. Whether it's being dragged.
  privateSetGrabbed(isGrabbed: boolean) {
    this.#setState('grabbed', isGrabbed);
  }

  // Private because it's only meant to be called by its Tree while it's
  // `virtual`. Whether it's laid out at all, which it isn't when neither it
  // nor any of its children are rendered.
  privateSetHidden(isHidden: boolean) {
    // Called for each of thousands each time a Tree's scrolled, so it's
    // skipped when there's nothing to do.
    if (isHidden !== this.#isHidden) {
      this.#isHidden = isHidden;
      this.#setState('private-hidden', isHidden);
    }
  }

  // Private because it's only meant to be called by the Virtualizer of a
  // `virtual` Tree. Its position among its siblings, which screenreaders
  // would otherwise count from the few that are rendered.
  privateSetPosition(position: { index: number; size: number } | null) {
    if (position) {
      this.setAttribute('aria-posinset', String(position.index));
      this.setAttribute('aria-setsize', String(position.size));
    } else {
      this.removeAttribute('aria-posinset');
      this.removeAttribute('aria-setsize');
    }
  }

  // Private for the same reason. Whether its label is laid out, which
  // `virtual` reserves for the Tree Items in or near view. Its children are
  // laid out or not on their own, so it's only its label. The active Tree
  // Item, "offscreen" once it's scrolled away from, has its label hidden too,
  // and stays in the accessibility tree as a Tree Item with no height, named
  // by its `aria-label`.
  privateSetRendering(rendering: Rendering) {
    this.#rendering = rendering;
    this.#setState('private-unrendered', rendering !== 'rendered');
  }

  override render() {
    return html`<div part="label" ${ref(this.#labelElementRef)}>
        <!-- The label -->
        <slot @slotchange=${this.#onLabelSlotChange}>
          <!--
            The label, plus anything else a design puts in a Tree Item
            @type {Element | string}
          -->
        </slot>
      </div>

      <div part="group" role=${this.items.length > 0 ? 'group' : 'none'}>
        <!-- Its children -->
        <slot name="item" @slotchange=${this.#onItemSlotChange}>
          <!--
            Its children. A nested Tree Item puts itself here.
            @type {TreeItem}
          -->
        </slot>

        ${when(
          this.busy,
          () =>
            html`<div aria-hidden="true" part="loading">
              <slot name="loading">
                <!-- @type {Element | string} -->
              </slot>
            </div>`,
        )}
      </div>`;
  }

  override updated(changes: PropertyValues<this>) {
    if (changes.has('selected')) {
      this.setAttribute('aria-selected', this.selected ? 'true' : 'false');
      this.#setState('selected', this.selected);

      // Its Tree selects one at a time, and needs to know when one is selected
      // other than by the user.
      this.dispatchEvent(
        new Event('private-selected-change', { bubbles: true }),
      );
    }

    if (changes.has('disabled')) {
      this.setAttribute('aria-disabled', this.disabled ? 'true' : 'false');
      this.#setState('disabled', this.disabled);

      // Its Tree moves the active Tree Item off one that's disabled.
      this.dispatchEvent(
        new Event('private-disabled-change', { bubbles: true }),
      );
    }

    if (changes.has('busy')) {
      this.setAttribute('aria-busy', this.busy ? 'true' : 'false');
      this.#setState('busy', this.busy);
    }

    if (changes.has('expandable')) {
      this.#updateExpanded();
    }

    if (changes.has('expanded')) {
      this.#updateExpanded();

      // As a native `<details>` does, though not as it's first rendered.
      // Bubbles, as Slab's events do, so its Tree hears it.
      if (changes.get('expanded') !== undefined) {
        this.dispatchEvent(
          new ToggleEvent('toggle', {
            bubbles: true,
            composed: true,
            newState: this.expanded ? 'open' : 'closed',
            oldState: this.expanded ? 'closed' : 'open',
          }),
        );
      }

      // Its Tree moves the active Tree Item off a child that's been hidden.
      this.dispatchEvent(
        new Event('private-expanded-change', { bubbles: true }),
      );
    }

    if (changes.has('label')) {
      this.#updateLabel();
    }

    // A change to `label` can change the value too, when there isn't one. For
    // a Tree Select, which submits it.
    if (changes.has('value') || changes.has('label')) {
      this.dispatchEvent(new Event('private-value-change', { bubbles: true }));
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
    this.#internals = this.attachInternals();

    // Its text can change without its slot's elements changing.
    new MutationObserver(this.#onTextChange).observe(this, {
      characterData: true,
      childList: true,
      subtree: true,
    });
  }

  #internals: ElementInternals;

  #isHidden = false;

  #labelElementRef = createRef<HTMLDivElement>();

  #rendering: Rendering = 'rendered';

  #value?: string;

  #onItemSlotChange = () => {
    this.#updateExpanded();

    // So `role` follows whether there are children.
    this.requestUpdate();
  };

  #onLabelSlotChange = () => {
    this.#updateLabel();
  };

  // Only for its own text. A Tree Item in it looks after its own.
  #onTextChange = () => {
    if (this.getAttribute('aria-label') !== this.text) {
      this.#updateLabel();

      // What it submits in a Tree Select, when it has no value.
      this.dispatchEvent(new Event('private-value-change', { bubbles: true }));
    }
  };

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // Only a Tree Item with children, or that's `expandable`, is expandable,
  // so only it has `aria-expanded`.
  #updateExpanded() {
    const isParent = this.privateIsParent;

    if (isParent) {
      this.setAttribute('aria-expanded', this.expanded ? 'true' : 'false');
    } else {
      this.removeAttribute('aria-expanded');
    }

    this.#setState('expanded', isParent && this.expanded);
    this.#setState('parent', isParent);
  }

  // Named from its label or its own text, not its children's, which a name
  // computed from its content would run on into.
  #updateLabel() {
    this.setAttribute('aria-label', this.text);
  }
}
