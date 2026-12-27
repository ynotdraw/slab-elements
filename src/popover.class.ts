import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { createRef, ref } from 'lit/directives/ref.js';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { styleMap } from 'lit/directives/style-map.js';
import LitElement from './library/lit-element.js';
import popupPosition, {
  type PopupAlign,
  type PopupPlacement,
} from './library/popup-position.js';
import slab from './library/version.js';
import styles from './popover.styles.js';

/**
 * A popover with no visual styles, around a native `[popover="auto"]`, so it
 * opens in the top layer and is dismissed the way one is: by Escape, by a
 * click outside it, and by another popover opening. None of that is
 * reimplemented here.
 *
 * Its anchor, the element that opens it, is whatever is slotted into `anchor`.
 * The obvious wiring is `popovertarget` or `commandfor`, which would also give
 * the anchor its `aria-expanded` for free. Neither can reach across a shadow
 * root, and the anchor is outside this one while the popover is inside. So a
 * click on the anchor calls `showPopover({ source })` or `hidePopover()`
 * instead. `source` gives the platform part of what `popovertarget` would: it
 * makes the anchor the popover's implicit one for positioning, and focus goes
 * back to it on close. The rest is done here, and is the reason this component
 * is more than a slot: `aria-expanded` on the anchor, focus going back to it
 * from slotted content (which the platform doesn't count as inside the
 * popover), and a second click on the anchor closing the popover rather than
 * light dismiss closing it and the click opening it again. A Slab anchor, such
 * as a Copy Button, passes `aria-expanded` on to its own button.
 *
 * `open` reflects whether the popover is open, however it got there or went
 * away, and setting it opens or closes the popover. "beforetoggle" and
 * "toggle" are the popover's own, dispatched again from the host because
 * neither leaves the shadow root. Cancelling "beforetoggle" cancels the
 * opening, as it does on a native popover.
 *
 * Give it a `label` when what it holds is a dialog, such as a form or a set
 * of controls, rather than a few words about its anchor. The popover is then
 * a non-modal `role="dialog"` named by the label, the way react-aria's is,
 * and its anchor gets `aria-haspopup="dialog"`. Without one, it's a plain
 * container, read as content that follows its anchor.
 *
 * Positioning is the one place it carries CSS beyond the bare minimum. Left to
 * the browser, a popover is centered in the viewport, not by its anchor, which
 * isn't a look so much as not working. So it's put beside its anchor with CSS
 * anchor positioning and flipped when it would leave the screen. `placement`
 * picks the side, `align` how it lines up with the anchor, and `offset` how
 * much farther away it sits. Every visual choice is left to `::part(popover)`,
 * which can also position it itself. Where anchor positioning isn't
 * supported, the popover falls back to the browser's centering.
 *
 * @attr {PopupAlign} [align='center'] - How it lines up with its anchor: by their start edges, their centers, or their end edges. Above or below its anchor, "start" is the left in a left-to-right page and the right in a right-to-left one. Beside it, it's the top.
 * @attr {string} [label] - Makes the popover a dialog named by it. Leave it unset when the popover only holds a few words about its anchor.
 * @attr {number} [offset=0] - How many pixels farther from its anchor it sits, on top of any margin on `::part(popover)`.
 * @attr {boolean} [open=false] - Whether it's open. Set it to open or close it.
 * @attr {PopupPlacement} [placement='bottom'] - The side of its anchor it opens on, when there's room. It flips when there isn't.
 *
 * @slot {Element | string}
 * @slot {Element} [anchor] - What opens it, such as a button
 *
 * @csspart popover - The popover's content
 *
 * @cssstate open - While it's open.
 *
 * @fires {ToggleEvent} beforetoggle - Before it opens or closes, as a `ToggleEvent` that doesn't bubble. Cancel it while it's opening to keep it closed.
 * @fires {ToggleEvent} toggle - When it opens or closes, as a `ToggleEvent` with `oldState` and `newState` that doesn't bubble, as a popover's does.
 *
 * @method hide - Closes it.
 * @method show - Opens it.
 *
 * @method toggle - Opens it when it's closed, and closes it when it's open, as a native popover's `togglePopover()` does. `true` only opens it and `false` only closes it. Returns whether it's open.
 * @param {boolean} [force]
 * @returns boolean
 */
export default class Popover extends LitElement {
  /**
   * How it lines up with its anchor: by their start edges, their centers, or
   * their end edges. Above or below its anchor, "start" is the left in a
   * left-to-right page and the right in a right-to-left one. Beside it, it's
   * the top.
   */
  @property({ reflect: true, useDefault: true })
  align: PopupAlign = 'center';

  /**
   * Makes the popover a dialog named by it. Leave it unset when the popover
   * only holds a few words about its anchor.
   */
  @property({ reflect: true })
  label?: string;

  /**
   * How many pixels farther from its anchor it sits, on top of any margin
   * on `::part(popover)`.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  offset = 0;

  @property({ reflect: true, type: Boolean })
  open = false;

  /**
   * The side of its anchor it opens on, when there's room. It flips when
   * there isn't.
   */
  @property({ reflect: true, useDefault: true })
  placement: PopupPlacement = 'bottom';

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override disconnectedCallback() {
    // The browser closes its popover as it leaves the page, and doesn't say so.
    // Before its refs are cleared, which find the anchor.
    if (this.hasUpdated) {
      this.#sync(false);
    }

    super.disconnectedCallback();
  }

  hide(): void {
    if (this.#isPopoverOpen) {
      this.#popoverElementRef.value?.hidePopover();
    }
  }

  override render() {
    // The slot is never clicked itself. The click is its anchor's, which a
    // keyboard clicks too, the way it clicks any button.
    //
    // eslint-disable-next-line lit-a11y/click-events-have-key-events
    return html`<slot
        name="anchor"
        @click=${this.#onAnchorSlotClick}
        @pointerdown=${this.#onAnchorSlotPointerDown}
        @slotchange=${this.#onAnchorSlotChange}
        ${ref(this.#anchorSlotElementRef)}
      >
        <!-- @type {Element} -->
      </slot>

      <div
        aria-label=${ifDefined(this.label)}
        data-test="popover"
        part="popover"
        popover="auto"
        role=${ifDefined(this.label ? 'dialog' : undefined)}
        style=${styleMap(popupPosition(this))}
        @beforetoggle=${this.#onPopoverBeforeToggle}
        @toggle=${this.#onPopoverToggle}
        ${ref(this.#popoverElementRef)}
      >
        <!-- The popover's content -->
        <slot>
          <!-- @type {Element | string} -->
        </slot>
      </div>`;
  }

  show(): void {
    // Only an element can be a `source`. Browsers that don't know the option
    // ignore it, and the popover still opens.
    if (!this.#isPopoverOpen) {
      this.#popoverElementRef.value?.showPopover({ source: this.#anchor });
    }
  }

  // As a native popover's `togglePopover(force)`: `true` only opens it,
  // `false` only closes it, and it returns whether it's open.
  toggle(force?: boolean): boolean {
    const isOpening = force ?? !this.#isPopoverOpen;

    if (isOpening) {
      this.show();
    } else {
      this.hide();
    }

    return this.#isPopoverOpen;
  }

  override updated(changes: PropertyValues<this>) {
    if (changes.has('label')) {
      this.#syncAnchor();
    }

    // The popover can't be opened before it's rendered, so an `open` set
    // before then is acted on here.
    if (changes.has('open')) {
      if (this.open) {
        this.show();
      } else {
        this.hide();
      }

      // "beforetoggle" may have been cancelled, in which case `open` goes back
      // to the popover's word for it.
      this.open = this.#isPopoverOpen;
    }

    if (this.open) {
      this.#internals.states.add('open');
    } else {
      this.#internals.states.delete('open');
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
  }

  #anchorSlotElementRef = createRef<HTMLSlotElement>();

  #internals: ElementInternals;

  #isOpenOnAnchorPointerDown = false;

  #popoverElementRef = createRef<HTMLDivElement>();

  get #isPopoverOpen() {
    return this.#popoverElementRef.value?.matches(':popover-open') ?? false;
  }

  get #anchor(): HTMLElement | undefined {
    return this.#anchorSlotElementRef.value
      ?.assignedElements()
      .find((element): element is HTMLElement => {
        return element instanceof HTMLElement;
      });
  }

  #onAnchorSlotChange = () => {
    this.#syncAnchor();
  };

  // On the slot rather than the anchor, so an anchor swapped for another
  // doesn't need listeners moved. A disabled button never gets here, because
  // it never gets a click.
  #onAnchorSlotClick = (event: MouseEvent) => {
    // A pointer's click comes after light dismiss has already closed the
    // popover on "pointerup". `source` doesn't make the anchor part of the
    // popover as far as light dismiss is concerned: only `popovertarget` and
    // `commandfor` do. Toggling here would open it straight back up, so what
    // counts is whether it was open when the pointer went down.
    //
    // A keyboard's click has no pointer, and a `detail` of zero.
    if (event.detail > 0 && this.#isOpenOnAnchorPointerDown) {
      this.hide();
    } else {
      this.toggle();
    }
  };

  #onAnchorSlotPointerDown = () => {
    this.#isOpenOnAnchorPointerDown = this.#isPopoverOpen;
  };

  // Synchronous, unlike "toggle", which is queued. So `open` is already right
  // by the time `show()` or `hide()` returns.
  #onPopoverBeforeToggle = (event: ToggleEvent) => {
    // Chromium lets the popover's own "beforetoggle" out of the shadow root,
    // where Firefox and WebKit don't. Stopped so there's only ever the one
    // dispatched below.
    event.stopPropagation();

    const isCancelled = !this.dispatchEvent(
      new ToggleEvent('beforetoggle', {
        cancelable: event.cancelable,
        newState: event.newState,
        oldState: event.oldState,
      }),
    );

    if (isCancelled) {
      event.preventDefault();

      return;
    }

    // The platform gives focus back to a popover's `source` when it closes
    // with focus inside it. But "inside" means inside the popover's own tree,
    // and the content here is slotted, so it never counts. This does what the
    // platform would, before the popover closes and takes focus with it.
    //
    // `contains()` rather than `:focus-within`, which doesn't match while the
    // window itself isn't focused.
    // From its own root rather than the document, whose `activeElement` is the
    // host of any shadow root it's in.
    const { activeElement } = this.getRootNode() as Document | ShadowRoot;

    if (event.newState === 'closed' && this.contains(activeElement)) {
      this.#anchor?.focus();
    }

    this.#sync(event.newState === 'open');
  };

  #onPopoverToggle = (event: ToggleEvent) => {
    // A Disclosure or a Tree Item inside it dispatches its own, which bubbles
    // to here on its way up, and is about that one.
    if (event.target !== event.currentTarget) {
      return;
    }

    event.stopPropagation();

    // From the popover rather than `newState`. "toggle" is queued, so by the
    // time it arrives the popover may have closed again, and syncing to a
    // stale "open" would open it back up.
    this.#sync(this.#isPopoverOpen);

    this.dispatchEvent(
      new ToggleEvent('toggle', {
        newState: event.newState,
        oldState: event.oldState,
      }),
    );
  };

  #sync(isOpen: boolean) {
    this.open = isOpen;
    this.#syncAnchor();
  }

  // A labelled popover is a dialog, so its anchor says it opens one. One
  // without a label is only content beside the anchor, and says nothing of
  // what it opens, the way a disclosure button doesn't.
  #syncAnchor() {
    const anchor = this.#anchor;

    anchor?.setAttribute('aria-expanded', String(this.open));

    if (this.label) {
      anchor?.setAttribute('aria-haspopup', 'dialog');
    } else {
      anchor?.removeAttribute('aria-haspopup');
    }
  }
}
