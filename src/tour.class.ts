import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property } from 'lit/decorators.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { styleMap, type StyleInfo } from 'lit/directives/style-map.js';
import LitElement from './library/lit-element.js';
import popupPosition from './library/popup-position.js';
import required from './library/required.js';
import slab from './library/version.js';
import StringsController, { tourStrings } from './library/strings.js';
import ToggleEvents from './library/toggle-events.js';
import TourStep from './tour.step.class.js';
import styles from './tour.styles.js';

/**
 * A guided tour with no visual styles: a series of Tour Steps, each shown in
 * turn in a non-modal dialog beside the element it points at, with Back and
 * Next buttons to move through them and a button to close the tour.
 *
 * The dialog is a `[popover=manual]` in the top layer, put beside the current
 * step's anchor with CSS anchor positioning, as a Popover is, and flipped
 * when it would leave the screen. A step with no anchor opens in the middle
 * of the viewport. The anchor is scrolled into view when its step shows.
 *
 * Nothing on the page is blocked. The tour is a guide, not a modal, so the
 * user can still use what a step points at, and a click elsewhere doesn't
 * close it. Behind the dialog, `::part(highlight)` is laid over the anchor,
 * the same size, in the top layer. It's invisible and lets clicks through, so
 * a design can outline the anchor, or dim the rest of the page with a large
 * `box-shadow`.
 *
 * `open`, `show()`, `hide()` and `toggle()`, "beforetoggle" and "toggle" work
 * as they do on a Popover. Focus moves to the dialog when the tour opens and
 * each time it moves to another step, so a screenreader reads the step, and
 * goes back to where it was when the tour closes. Escape closes it while
 * focus is in it.
 *
 * The current step's `label` is shown at the top of the dialog, and names
 * it. A step without one shows no title, and the dialog is named by the
 * Tour's own `label`.
 *
 * `index` is the current step's, from 0. Back and Next move it and dispatch
 * "change". On the last step, Next reads "Done" and closes the tour, sets
 * `returnValue` to "done", as a `<dialog>`'s is set by the button that closed
 * it, and goes back to the first step for next time. Closed any other way,
 * `returnValue` is "" and `index` stays where it is, so the tour can pick up
 * where it left off.
 *
 * Style it through its parts and `:state(open)`, `:state(first)`,
 * `:state(last)` and `:state(anchored)`.
 *
 * @attr {string} label - Names the tour's dialog while the current step has no `label` of its own.
 * @attr {string} [back-label] - The Back button's text and so its accessible name, which it stays when an icon is slotted into `back-icon`. "Back" in English when unset.
 * @attr {string} [close-label] - The close button's text and so its accessible name, which it stays when an icon is slotted into `close-icon`. "Close tour" in English when unset.
 * @attr {string} [done-label] - The Next button's text and so its accessible name on the last step, which it stays when an icon is slotted into `done-icon`. "Done" in English when unset.
 * @attr {number} [index=0] - The current step's, from 0.
 * @attr {string} [next-label] - The Next button's text and so its accessible name, which it stays when an icon is slotted into `next-icon`. "Next" in English when unset.
 * @attr {boolean} [open=false] - Whether it's open. Set it to open or close it.
 *
 * @slot {TourStep} - The Tour Steps
 * @slot {Element} [back-icon] - An icon to show in the Back button in place of its text, such as an SVG. The button is still named by its back-label.
 * @slot {Element} [close-icon] - An icon to show in the close button in place of its text, such as an SVG. The button is still named by its close-label.
 * @slot {Element} [done-icon] - An icon to show in the Next button on the last step, in place of its text, such as a check mark. The button is still named by its done-label.
 * @slot {Element} [next-icon] - An icon to show in the Next button in place of its text, such as an SVG. The button is still named by its next-label.
 *
 * @csspart actions - The progress and the Back and Next buttons
 * @csspart back - The button to the previous step
 * @csspart close - The button that closes the tour
 * @csspart highlight - An invisible box over the current step's anchor, behind the dialog, that lets clicks through. Outline the anchor with it, or dim the rest of the page with a large `box-shadow`. It's only shown while the step has an anchor.
 * @csspart next - The button to the next step, which closes the tour on the last one
 * @csspart popover - The dialog
 * @csspart progress - How far through the tour the current step is, such as "2 of 5"
 * @csspart title - The current step's label, which names the dialog. It's hidden while the step has none.
 *
 * @cssstate anchored - While the current step is beside its anchor, rather than in the middle of the viewport.
 * @cssstate first - While its first step shows.
 * @cssstate last - While its last step shows.
 * @cssstate open - While it's open.
 *
 * @fires {ToggleEvent} beforetoggle - Before it opens or closes, as a `ToggleEvent` that doesn't bubble. Cancel it while it's opening to keep it closed.
 * @fires {Event} change - When the user moves to another step with Back or Next. Setting `index` doesn't dispatch it.
 * @fires {ToggleEvent} toggle - When it opens or closes, as a `ToggleEvent` with `oldState` and `newState` that doesn't bubble, as a popover's does.
 *
 * @prop {(index: number, total: number) => string} progressLabel - The progress's text, from the current step's index and how many steps there are. "1 of 3" and so on in English when unset.
 * @prop {string} returnValue - How it was last closed: "done" by Next on the last step, and "" any other way, as a `<dialog>`'s is the `value` of the button that closed it.
 *
 * @readonly
 * @prop {TourStep[]} steps - Its Tour Steps, in order.
 *
 * @method hide - Closes it.
 * @method show - Opens it.
 *
 * @method toggle - Opens it when it's closed, and closes it when it's open, as a native popover's `togglePopover()` does. `true` only opens it and `false` only closes it. Returns whether it's open.
 * @param {boolean} [force]
 * @returns boolean
 */
export default class Tour extends LitElement {
  /**
   * The Back button's text and so its accessible name, which it stays when an
   * icon is slotted into `back-icon`. "Back" in English when unset.
   */
  @property({ attribute: 'back-label', reflect: true })
  backLabel?: string;

  /**
   * The close button's text and so its accessible name, which it stays when
   * an icon is slotted into `close-icon`. "Close tour" in English when unset.
   */
  @property({ attribute: 'close-label', reflect: true })
  closeLabel?: string;

  /**
   * The Next button's text and so its accessible name on the last step,
   * which it stays when an icon is slotted into `done-icon`. "Done" in English
   * when unset.
   */
  @property({ attribute: 'done-label', reflect: true })
  doneLabel?: string;

  /**
   * The current step's, from 0.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  index = 0;

  /**
   * Names the tour's dialog while the current step has no `label` of its
   * own.
   */
  @property({ reflect: true })
  @required
  label?: string;

  /**
   * The Next button's text and so its accessible name, which it stays when an
   * icon is slotted into `next-icon`. "Next" in English when unset.
   */
  @property({ attribute: 'next-label', reflect: true })
  nextLabel?: string;

  @property({ reflect: true, type: Boolean })
  open = false;

  /**
   * The progress's text, from the current step's index and how many steps
   * there are. "1 of 3" and so on in English when unset.
   */
  @property({ attribute: false })
  progressLabel: (index: number, total: number) => string = (index, total) =>
    this.#strings.value.tourProgress(index, total);

  /**
   * How it was last closed: "done" by Next on the last step, and "" any other
   * way, as a `<dialog>`'s is the `value` of the button that closed it.
   */
  @property({ attribute: false })
  returnValue = '';

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  // Children rather than what's slotted, so they're known before the first
  // render, and `index` isn't clamped to a tour with no steps.
  get steps(): TourStep[] {
    return [...this.children].filter((child): child is TourStep => {
      return child instanceof TourStep;
    });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();

    // The browser closes its popover as it leaves the page, and doesn't say so.
    if (this.hasUpdated) {
      this.open = false;
    }
  }

  hide(): void {
    this.open = false;
  }

  override render() {
    const title = this.#step?.label;
    const isLast = this.#isLast;

    // On the buttons as well as in them, so they're still the buttons' names
    // when icons are slotted in place of the text.
    const backLabel = this.backLabel ?? this.#strings.value.tourBack;
    const closeLabel = this.closeLabel ?? this.#strings.value.tourClose;
    const doneLabel = this.doneLabel ?? this.#strings.value.tourDone;
    const nextLabel = this.nextLabel ?? this.#strings.value.tourNext;

    return html`<div
        data-test="highlight"
        part="highlight"
        popover="manual"
        @beforetoggle=${this.#onPopupToggle}
        @toggle=${this.#onPopupToggle}
        ${ref(this.#highlightElementRef)}
      ></div>

      <div
        aria-label=${ifDefined(title ? undefined : this.label)}
        aria-labelledby=${ifDefined(title ? 'title' : undefined)}
        data-test="popover"
        part="popover"
        role="dialog"
        style=${styleMap(this.#popoverStyles)}
        tabindex="-1"
        popover="manual"
        @beforetoggle=${this.#onPopupToggle}
        @keydown=${this.#onPopoverKeyDown}
        @toggle=${this.#onPopupToggle}
        ${ref(this.#popoverElementRef)}
      >
        <!-- The dialog -->
        <div id="title" part="title" ?hidden=${!title}>
          <!-- The current step's label, which names the dialog. It's hidden while the step has none. -->
          ${title}
        </div>

        <slot @slotchange=${this.#onSlotChange}>
          <!--
            The Tour Steps
            @type {TourStep}
          -->
        </slot>

        <div part="actions">
          <!-- The progress and the Back and Next buttons -->
          <span part="progress">
            <!-- How far through the tour the current step is, such as "2 of 5" -->
            ${this.progressLabel(this.index, this.steps.length)}
          </span>

          <button
            aria-disabled=${this.index === 0 ? 'true' : 'false'}
            aria-label=${backLabel}
            part="back"
            type="button"
            @click=${this.#onBackClick}
          >
            <!-- The button to the previous step -->
            <slot name="back-icon">
              <!--
                An icon to show in the Back button in place of its text, such as an SVG. The button is still named by its back-label.
                @type {Element}
              -->
              ${backLabel}
            </slot>
          </button>

          <button
            aria-label=${isLast ? doneLabel : nextLabel}
            part="next"
            type="button"
            @click=${this.#onNextClick}
          >
            <!-- The button to the next step, which closes the tour on the last one -->
            ${
              isLast
                ? html`<slot name="done-icon">
                    <!--
                      An icon to show in the Next button on the last step, in place of its text, such as a check mark. The button is still named by its done-label.
                      @type {Element}
                    -->
                    ${doneLabel}
                  </slot>`
                : html`<slot name="next-icon">
                    <!--
                      An icon to show in the Next button in place of its text, such as an SVG. The button is still named by its next-label.
                      @type {Element}
                    -->
                    ${nextLabel}
                  </slot>`
            }
          </button>
        </div>

        <button
          aria-label=${closeLabel}
          part="close"
          type="button"
          @click=${this.#onCloseClick}
        >
          <!-- The button that closes the tour -->
          <slot name="close-icon">
            <!--
              An icon to show in the close button in place of its text, such as an SVG. The button is still named by its close-label.
              @type {Element}
            -->
            ${closeLabel}
          </slot>
        </button>
      </div>`;
  }

  show(): void {
    this.open = true;
  }

  // As a native popover's `togglePopover(force)`: `true` only opens it,
  // `false` only closes it, and it returns whether it's open.
  toggle(force?: boolean): boolean {
    this.open = force ?? !this.open;

    // It opens and closes in an update, which is run now rather than in a
    // microtask, so what's returned accounts for anything that kept it
    // closed, as a native popover's does.
    if (this.hasUpdated) {
      this.performUpdate();
    }

    return this.open;
  }

  override updated(changes: PropertyValues<this>) {
    this.#sync(changes.has('index') || changes.has('open'));

    const toggle = this.#toggleEvents.update(this.open);

    if (toggle) {
      this.dispatchEvent(new ToggleEvent('toggle', toggle));
    }

    this.#setState('open', this.open);
    this.#setState('first', this.index === 0);
    this.#setState('last', this.#isLast);
    this.#setState('anchored', this.open && Boolean(this.#anchor));
  }

  // Kept to a step that exists, however `index` was set. With no
  // steps it's 0, and what it was set to waits for them.
  override willUpdate(changes: PropertyValues<this>) {
    if (this.steps.length > 0) {
      this.index = this.#pendingIndex ?? this.index;
      this.#pendingIndex = undefined;
    } else if (changes.has('index')) {
      this.#pendingIndex = this.index;
    }

    const last = Math.max(this.steps.length - 1, 0);
    this.index = Math.min(Math.max(Math.trunc(this.index) || 0, 0), last);

    for (const [index, step] of this.steps.entries()) {
      step.hidden = index !== this.index;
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
    this.addEventListener('private-step-change', this.#onStepChange);
  }

  // The element focus goes back to when the tour closes.
  #focusBefore: HTMLElement | null = null;

  #highlightElementRef = createRef<HTMLElement>();

  #internals: ElementInternals;

  // What `index` was set to before there were steps.
  #pendingIndex?: number;

  #popoverElementRef = createRef<HTMLElement>();

  // "" unless the tour is closing because it's done, which sets it first.
  #returnValue?: string;

  // What the popups were last shown beside, so they're only shown again when
  // that changes.
  #shownAnchor?: Element | null;

  #strings = new StringsController(this, tourStrings);

  #toggleEvents = new ToggleEvents();

  get #anchor(): HTMLElement | null {
    const anchor = this.#step?.anchorElement;

    return anchor instanceof HTMLElement ? anchor : null;
  }

  get #isLast() {
    return this.index >= this.steps.length - 1;
  }

  get #popoverStyles(): StyleInfo {
    const step = this.#step;

    // A step with no anchor is left where the browser puts a popover, in the
    // middle of the viewport.
    return step && this.#anchor ? popupPosition(step) : {};
  }

  get #step(): TourStep | undefined {
    return this.steps.at(this.index);
  }

  #onBackClick = () => {
    if (this.index > 0) {
      this.#go(this.index - 1);
    }
  };

  #onCloseClick = () => {
    this.hide();
  };

  #onNextClick = () => {
    if (this.#isLast) {
      this.#returnValue = 'done';
      this.index = 0;
      this.hide();
    } else {
      this.#go(this.index + 1);
    }
  };

  #onPopoverKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      // Only the tour closes. Canceling the event keeps an enclosing
      // `<dialog>` open, and Safari in full screen.
      event.preventDefault();
      event.stopPropagation();
      this.hide();
    }
  };

  // The popups are shown and hidden each time the step moves, so theirs
  // aren't the tour's own "beforetoggle" and "toggle", which are dispatched
  // from the host. Chromium lets a popover's out of the shadow root, where
  // Firefox and WebKit don't, so they're stopped everywhere.
  #onPopupToggle = (event: Event) => {
    event.stopPropagation();
  };

  #onSlotChange = () => {
    this.requestUpdate();
  };

  #onStepChange = () => {
    this.requestUpdate();
  };

  // The element with focus, looking into shadow roots, so focus goes back to
  // a control inside a Slab element rather than to its host.
  #getFocused() {
    let focused = document.activeElement;

    while (focused?.shadowRoot?.activeElement) {
      focused = focused.shadowRoot.activeElement;
    }

    return focused as HTMLElement | null;
  }

  #go(index: number) {
    this.index = index;
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  // `contains()` rather than `:focus-within`, which doesn't match while the
  // window itself isn't focused. From its own root rather than the document,
  // whose `activeElement` is the host of any shadow root it's in.
  #isFocusInside() {
    const { activeElement } = this.getRootNode() as Document | ShadowRoot;

    return this.contains(activeElement);
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // Shows the popups beside the current step's anchor, or hides them.
  // `isMoved` is whether the tour has just opened or moved to another step,
  // which brings its anchor into view and focus to the dialog.
  #sync(isMoved: boolean) {
    const popover = this.#popoverElementRef.value;
    const highlight = this.#highlightElementRef.value;

    // Only ever called once both have rendered.
    /* v8 ignore next 3 */
    if (!popover || !highlight) {
      return;
    }

    const isShown = popover.matches(':popover-open');

    if (this.open && this.steps.length > 0) {
      if (!isShown) {
        const isCancelled = !this.dispatchEvent(
          new ToggleEvent('beforetoggle', {
            cancelable: true,
            newState: 'open',
            oldState: 'closed',
          }),
        );

        if (isCancelled) {
          this.open = false;
          return;
        }

        this.#focusBefore = this.#getFocused();
      }

      const anchor = this.#anchor;

      // A popover's implicit anchor is the `source` it's shown with, and
      // can't be changed while it's open. So both are hidden and shown again
      // beside the new anchor, the highlight first, so the dialog is above it
      // in the top layer.
      if (!isShown || anchor !== this.#shownAnchor) {
        if (isShown) {
          popover.hidePopover();
        }

        if (highlight.matches(':popover-open')) {
          highlight.hidePopover();
        }

        if (anchor) {
          highlight.showPopover({ source: anchor });
          popover.showPopover({ source: anchor });
        } else {
          popover.showPopover();
        }

        this.#shownAnchor = anchor;
      }

      if (isMoved) {
        anchor?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        popover.focus({ preventScroll: true });
      }

      return;
    }

    // A tour with no steps can't open.
    if (!isShown) {
      this.open = false;
      return;
    }

    this.dispatchEvent(
      new ToggleEvent('beforetoggle', {
        newState: 'closed',
        oldState: 'open',
      }),
    );

    this.returnValue = this.#returnValue ?? '';
    this.#returnValue = undefined;

    const isFocusInside = this.#isFocusInside();

    popover.hidePopover();
    highlight.hidePopover();
    this.#shownAnchor = undefined;

    if (isFocusInside) {
      this.#focusBefore?.focus();
    }

    this.#focusBefore = null;

    // A tour whose steps were all removed while it was open closes.
    this.open = false;
  }
}
