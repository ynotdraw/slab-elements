import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { createRef, ref } from 'lit/directives/ref.js';
import { property } from 'lit/decorators.js';
import { styleMap } from 'lit/directives/style-map.js';
import { AnyElement } from './library/browser-classes.js';
import LitElement from './library/lit-element.js';
import popupPosition, {
  type PopupAlign,
  type PopupPlacement,
} from './library/popup-position.js';
import slab from './library/version.js';
import ToggleEvents from './library/toggle-events.js';
import assertSlot from './library/assert-slot.js';
import uniqueId from './library/unique-id.js';
import styles from './tooltip.styles.js';

/**
 * A tooltip with no visual styles: `[role=tooltip]` content, shown in the top
 * layer beside the element slotted as its `anchor`.
 *
 * It opens when the anchor is hovered, after `open-delay`, and at once when the
 * anchor is focused. It closes when the pointer leaves, after `close-delay`,
 * when the anchor loses focus, and on Escape. The pointer can cross from the
 * anchor onto the tooltip without it closing, so its content can be read at
 * any zoom, which is what WCAG 1.4.13 asks of content shown on hover.
 *
 * The anchor is described by the tooltip's content. ARIA references can't
 * cross a shadow root, so the content is slotted rather than rendered: it
 * stays in the anchor's tree, and the anchor's `aria-describedby` points at it.
 * A Slab anchor, such as a Copy Button, passes that on to the element in its
 * shadow root that has focus.
 *
 * It's placed beside its anchor with CSS anchor positioning, as Popover is, and
 * flipped when it would leave the screen. `placement` picks the side, `align`
 * how it lines up with the anchor, and `offset` how much farther away it sits.
 * Every visual choice is left to `::part(tooltip)`. Where anchor positioning isn't supported, the tooltip
 * falls back to the browser's centering.
 *
 * Style it through its `tooltip` part and `:state(open)`.
 *
 * @attr {PopupAlign} [align='center'] - How it lines up with its anchor: by their start edges, their centers, or their end edges. Above or below its anchor, "start" is the left in a left-to-right page and the right in a right-to-left one. Beside it, it's the top.
 * @attr {number} [close-delay=200] - How many milliseconds it waits after the pointer and focus leave before it closes.
 * @attr {boolean} [disabled=false] - The tooltip doesn't open and doesn't describe its anchor.
 * @attr {number} [offset=0] - How many pixels farther from its anchor it sits, on top of any margin on `::part(tooltip)`.
 * @attr {boolean} [open=false] - Whether it's open. Set it to open or close it.
 * @attr {number} [open-delay=300] - How many milliseconds the pointer rests on the anchor before it opens.
 * @attr {PopupPlacement} [placement='bottom'] - The side of its anchor it opens on, when there's room. It flips when there isn't.
 *
 * @slot {Element} - The tooltip's content, which describes the anchor
 * @slot {Element} anchor - The element the tooltip is for. It should be one that can be focused.
 *
 * @csspart tooltip - The tooltip
 *
 * @cssstate disabled - While it's disabled.
 * @cssstate open - While it's open.
 *
 * @fires {ToggleEvent} beforetoggle - Before it opens or closes, as a `ToggleEvent` that doesn't bubble. Cancel it while it's opening to keep it closed.
 * @fires {ToggleEvent} toggle - When it opens or closes, as a `ToggleEvent` with `oldState` and `newState` that doesn't bubble, as a popover's does.
 *
 * @method hide - Closes it at once, without waiting for `close-delay`.
 * @method show - Opens it at once, without waiting for `open-delay`. It doesn't open while it's disabled.
 *
 * @method toggle - Opens it when it's closed, and closes it when it's open, as a native popover's `togglePopover()` does. `true` only opens it and `false` only closes it. Returns whether it's open.
 * @param {boolean} [force]
 * @returns boolean
 */
export default class Tooltip extends LitElement {
  @property({
    attribute: 'close-delay',
    reflect: true,
    type: Number,
    useDefault: true,
  })
  closeDelay = 200;

  /**
   * The tooltip doesn't open and doesn't describe its anchor.
   */
  @property({ reflect: true, type: Boolean })
  disabled = false;

  @property({
    attribute: 'open-delay',
    reflect: true,
    type: Number,
    useDefault: true,
  })
  openDelay = 300;

  @property({ reflect: true, type: Boolean })
  open = false;

  /**
   * The side of its anchor it opens on, when there's room. It flips when there
   * isn't.
   */
  @property({ reflect: true, useDefault: true })
  placement: PopupPlacement = 'bottom';

  /**
   * How it lines up with its anchor: by their start edges, their centers, or
   * their end edges. Above or below its anchor, "start" is the left in a
   * left-to-right page and the right in a right-to-left one. Beside it, it's
   * the top.
   */
  @property({ reflect: true, useDefault: true })
  align: PopupAlign = 'center';

  /**
   * How many pixels farther from its anchor it sits, on top of any margin on
   * `::part(tooltip)`.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  offset = 0;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override connectedCallback() {
    super.connectedCallback();

    // On the document rather than on the anchor, so a tooltip opened by hover
    // is dismissed by Escape too, wherever focus happens to be.
    document.addEventListener('keydown', this.#onDocumentKeyDown, {
      capture: true,
    });

    // Moved in the page, which took away what its anchor had.
    if (this.hasUpdated) {
      this.#describe(this.#anchor);
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();

    document.removeEventListener('keydown', this.#onDocumentKeyDown, {
      capture: true,
    });

    clearTimeout(this.#timeoutId);
    this.#describe(null);

    // The browser closes its popover as it leaves the page, and doesn't say
    // so.
    if (this.hasUpdated) {
      this.open = false;
    }
  }

  override firstUpdated() {
    this.#sync();
  }

  /**
   * Closes it at once, without waiting for `close-delay`.
   */
  hide(): void {
    clearTimeout(this.#timeoutId);
    this.open = false;
  }

  override render() {
    /* eslint-disable lit-a11y/accessible-name */
    return html`<slot
        name="anchor"
        @slotchange=${this.#onSlotChange}
        ${assertSlot([AnyElement])}
        ${ref(this.#anchorSlotElementRef)}
      >
        <!--
          The element the tooltip is for. It should be one that can be focused.
          @required
          @type {Element}
        -->
      </slot>

      <!--
        "manual" rather than "hint". "hint" would close the tooltip on outside
        clicks and on Escape for us, but only where it's supported, and the
        tooltip handles Escape itself anyway. "manual" behaves the same in
        every browser and never closes a consumer's other popovers.

        No accessible name: a tooltip is named by its content, and ARIA doesn't
        require one.
      -->
      <div
        part="tooltip"
        style=${styleMap(popupPosition(this))}
        popover="manual"
        role="tooltip"
        @beforetoggle=${this.#onTooltipBeforeToggle}
        ${ref(this.#tooltipElementRef)}
      >
        <slot
          @slotchange=${this.#onSlotChange}
          ${assertSlot([AnyElement])}
          ${ref(this.#defaultSlotElementRef)}
        >
          <!--
            The tooltip's content, which describes the anchor
            @required
            @type {Element}
          -->
        </slot>
      </div>`;
  }

  /**
   * Opens it at once, without waiting for `open-delay`. It doesn't open while
   * it's disabled.
   */
  show(): void {
    clearTimeout(this.#timeoutId);

    if (!this.disabled) {
      this.open = true;
    }
  }

  // As a native popover's `togglePopover(force)`: `true` only opens it,
  // `false` only closes it, and it returns whether it's open.
  toggle(force?: boolean): boolean {
    const isOpening = force ?? !this.open;

    if (isOpening) {
      this.show();
    } else {
      this.hide();
    }

    // It opens and closes in an update, which is run now rather than in a
    // microtask, so what's returned accounts for anything that kept it closed,
    // as a native popover's does.
    if (this.hasUpdated) {
      this.performUpdate();
    }

    return this.open;
  }

  override updated(changes: PropertyValues<this>) {
    if (changes.has('disabled')) {
      if (this.disabled) {
        this.#internals.states.add('disabled');
      } else {
        this.#internals.states.delete('disabled');
      }
    }

    if (changes.has('disabled') && this.disabled) {
      this.open = false;
    }

    if (changes.has('open') || changes.has('disabled')) {
      this.#sync();
    }

    const toggle = this.#toggleEvents.update(this.open);

    if (toggle) {
      this.dispatchEvent(new ToggleEvent('toggle', toggle));
    }

    if (changes.has('disabled')) {
      this.#describe(this.#anchor);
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

    // On the host, which the tooltip is inside of even in the top layer. So
    // moving the pointer from the anchor onto the tooltip leaves and enters
    // again, and only closes it if it takes longer than `close-delay`.
    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('focusout', this.#onFocusOut);
    this.addEventListener('mouseenter', this.#onMouseEnter);
    this.addEventListener('mouseleave', this.#onMouseLeave);
  }

  #anchorSlotElementRef = createRef<HTMLSlotElement>();

  #defaultSlotElementRef = createRef<HTMLSlotElement>();

  #describedAnchor: Element | null = null;

  // The IDs this tooltip added to its anchor's `aria-describedby`, so they,
  // and only they, can be taken back out.
  #describedByIds: string[] = [];

  #internals: ElementInternals;

  #timeoutId?: ReturnType<typeof setTimeout>;

  #toggleEvents = new ToggleEvents();

  #tooltipElementRef = createRef<HTMLElement>();

  get #anchor(): Element | null {
    return this.#anchorSlotElementRef.value?.assignedElements().at(0) ?? null;
  }

  #onDocumentKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && this.open) {
      // Only the tooltip closes. Canceling the event keeps an enclosing
      // `<dialog>` open, and Safari in full screen.
      event.preventDefault();
      event.stopPropagation();

      clearTimeout(this.#timeoutId);
      this.open = false;
    }
  };

  #onFocusIn = (event: FocusEvent) => {
    clearTimeout(this.#timeoutId);

    if (
      !this.disabled &&
      event.target instanceof Node &&
      this.#anchor?.contains(event.target)
    ) {
      this.open = true;
    }
  };

  #onFocusOut = () => {
    clearTimeout(this.#timeoutId);
    this.open = false;
  };

  #onMouseEnter = () => {
    clearTimeout(this.#timeoutId);

    if (!this.open && !this.disabled) {
      this.#timeoutId = setTimeout(() => {
        this.open = true;
      }, this.openDelay);
    }
  };

  #onMouseLeave = () => {
    clearTimeout(this.#timeoutId);

    // Focus keeps it open. The pointer leaving isn't a reason to hide what
    // the focused element is described by.
    if (this.open && !this.#anchor?.matches(':focus-within')) {
      this.#timeoutId = setTimeout(() => {
        this.open = false;
      }, this.closeDelay);
    }
  };

  // The popover's own, dispatched again from the host, where a consumer can
  // cancel an opening, as on a native popover. Chromium lets the popover's
  // out of the shadow root, where Firefox and WebKit don't, so it's stopped
  // and there's only ever the host's.
  #onTooltipBeforeToggle = (event: ToggleEvent) => {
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
    }
  };

  // An attribute rather than `ariaDescribedByElements`. Element reflection
  // can't reach into a shadow root either, so it buys nothing here. A Slab
  // anchor reflects it onto its own focused element itself. And Playwright's
  // role queries and ARIA snapshots, and Axe, only read the attribute.
  //
  // The anchor's own IDs are kept, so a consumer can describe it by something
  // else as well.
  #describe(anchor: Element | null) {
    if (this.#describedAnchor) {
      const ids = (this.#describedAnchor.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .filter((id) => id && !this.#describedByIds.includes(id));

      if (ids.length > 0) {
        this.#describedAnchor.setAttribute('aria-describedby', ids.join(' '));
      } else {
        this.#describedAnchor.removeAttribute('aria-describedby');
      }
    }

    this.#describedByIds = [];
    this.#describedAnchor = null;

    if (!anchor || this.disabled || !this.isConnected) {
      return;
    }

    const contents = this.#defaultSlotElementRef.value?.assignedElements();

    /* v8 ignore next 3 */
    if (!contents) {
      return;
    }

    for (const content of contents) {
      content.id ||= uniqueId();
      this.#describedByIds.push(content.id);
    }

    const ids = (anchor.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter(Boolean);

    anchor.setAttribute(
      'aria-describedby',
      [...ids, ...this.#describedByIds].join(' '),
    );

    this.#describedAnchor = anchor;
  }

  #onSlotChange() {
    this.#describe(this.#anchor);
  }

  #sync() {
    const tooltip = this.#tooltipElementRef.value;
    const anchor = this.#anchor;

    // Only ever called once the tooltip has rendered.
    /* v8 ignore next 3 */
    if (!tooltip) {
      return;
    }

    if (this.open && !this.disabled && anchor) {
      this.#internals.states.add('open');

      if (!tooltip.matches(':popover-open')) {
        tooltip.showPopover();
      }

      // A "beforetoggle" listener can keep it closed.
      if (!tooltip.matches(':popover-open')) {
        this.#internals.states.delete('open');
        this.open = false;
      }

      return;
    }

    this.#internals.states.delete('open');

    if (tooltip.matches(':popover-open')) {
      tooltip.hidePopover();
    }
  }
}
