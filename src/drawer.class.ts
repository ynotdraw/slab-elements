import type { CSSResultGroup, CSSResultOrNative } from 'lit';
import { property } from 'lit/decorators.js';
import Dialog from './dialog.class.js';
import styles from './drawer.styles.js';

// Let go of short of the first snap point by more than this much of it, it
// closes.
const closeThreshold = 0.25;

// Form fields, whose own pointer is for picking, typing or selecting, so a
// press on one doesn't start a swipe.
const fields =
  "input, select, textarea, [contenteditable]:not([contenteditable='false'])";

// Faster than this, in pixels a millisecond, a swipe is a flick, which goes on
// to the next snap point rather than the nearest.
const flickVelocity = 0.5;

// A pointer held still for longer than this, in milliseconds, before it's let
// go of isn't flicked.
const stillTime = 100;

// How far a press moves, in pixels, before it's a swipe.
const threshold = 8;

interface Point {
  token: string | undefined;
  visible: number;
}

interface Swipe {
  offset: number;
  pointerId: number;
  position: number;
  samples: { position: number; time: number }[];
}

/**
 * A dialog with no visual styles for a side panel. It's Dialog, so setting
 * `open` or calling `show()` opens it non-modally and the page behind it stays
 * interactive: there's no focus trap, no `::backdrop`, and nothing is made
 * inert. `showModal()` opens it as a modal, with a backdrop, the way it opens a
 * `<dialog>`.
 *
 * Everything else is Dialog's: `open`, `returnValue`, `close(returnValue)`, a
 * slotted `<form method="dialog">`, the label, focus moving into it when it
 * opens, and "cancel" and "close" from the host. Focus goes back to where it was
 * when it closes, which the `<dialog>` does itself.
 *
 * A non-modal `<dialog>` ignores Escape unless it has `closedby`, so `closedby`
 * defaults to "closerequest" here. Escape closes it, and "cancel" can still be
 * canceled to keep it open. Set "none" to turn that off, or "any" to also close
 * it on a click outside it.
 *
 * Which edge it's anchored to, and how it gets there, is how it looks. Position
 * it through `::part(dialog)`.
 *
 * With `swipe-direction`, it can be swiped that way to close it, as a bottom
 * sheet is: "down" for one on the bottom edge. A swipe that's let go of far
 * enough, or flicked, asks it to close, as Escape does, so "cancel" comes
 * first and can keep it open. Otherwise it goes back. `closedby="none"` keeps
 * a swipe from closing it too. A swipe starts anywhere in it but a form field,
 * and not from a "pointerdown" that's canceled. It follows the pointer by its
 * `translate`, and is `:state(swiping)` until it's let go of.
 *
 * `--drawer-offset`, on `::part(dialog)`, is how far it is from all the way
 * open, for an animation that starts where a swipe let go of it. When "cancel"
 * is canceled, the drawer goes back but `--drawer-offset` stays where the swipe
 * left it, so an animation of your own that calls `close()` when it's done can
 * pick up from there.
 *
 * With `snap-points` as well, it rests at one of them rather than all the way
 * open, and a swipe moves it from one to the next. Each is how much of it
 * shows: a fraction of the viewport like "0.5", a length in "px" or "rem", or a
 * percentage of the viewport. It opens at `snap-point`, or the first, and
 * `snapPoint` is the one it's at. A swipe that moves it dispatches
 * "snappointchange". Focus moving to something past the viewport's edge opens
 * it all the way, so the keyboard never ends up somewhere that can't be seen.
 * When what it would focus as it opens is past the edge, it focuses itself
 * instead, so it still peeks, and Tab moves on from there.
 *
 * @attr {'any'|'closerequest'|'none'} [closedby] - Passed to the `<dialog>`. "any" closes it on a click outside it where the browser supports that. Browsers that don't ignore it.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [label] - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {boolean} [modal=false] - Opens it as a modal when `open` is set, as `showModal()` does, for a modal opened declaratively. Not on a native `<dialog>`, where `open` always opens a non-modal one. `show()` and `showModal()` open it as they say whatever it is, and a change while it's open waits for it to open again.
 * @attr {boolean} [open=false] - Whether it's open. Setting it opens it non-modally, as `open` does on a `<dialog>`, unless `modal` is set.
 * @attr {string} [snap-point] - The snap point it opens at, from `snap-points`. It's the first when this isn't one of them. `snapPoint` is where it is now.
 * @attr {string} [snap-points] - Where it rests, as a space-separated list of how much of it shows at each: a fraction of the viewport such as "0.5", a length in "px" or "rem", or a percentage of the viewport, such as "0.4 1" or "148px 100%". A number over 1 is pixels. Only with `swipe-direction`, which says which edge they're from.
 * @attr {'down'|'left'|'right'|'up'} [swipe-direction] - Which way a swipe closes it, for a drawer on that edge: "down" for one on the bottom. Without it, it can't be swiped.
 *
 * @slot {Element | string}
 * @slot {Element | string} [label] - Its heading, in place of `label`
 *
 * @csspart dialog - The native dialog. A modal one's backdrop is its ::backdrop
 * @csspart label - The label
 *
 * @cssstate open - While it's open.
 * @cssstate swiping - While it's swiped, until it's let go of.
 *
 * @fires {Event} cancel - When something asks it to close: Escape, a click outside with `closedby="any"`, or `requestClose()`. Cancel it to keep it open, as a native dialog's.
 * @fires {Event} close - When it closes, as a native dialog's does.
 * @fires {Event} snappointchange - When it moves to another snap point as it's swiped, or as focus moves past the viewport's edge. Setting `snapPoint` doesn't dispatch it.
 * @fires {ToggleEvent} toggle - When it opens or closes, as a `ToggleEvent` with `oldState` and `newState` that doesn't bubble, as a popover's does.
 *
 * @prop {string} returnValue - The `<dialog>`'s, so `close(returnValue)` and a `<form method="dialog">` set it the way they do natively.
 * @prop {string | undefined} snapPoint - The snap point it's at, from `snap-points`. It's set when it's swiped to another, and goes back to `snap-point` when it closes. Set it to move it.
 *
 * @method close - Closes it, setting `returnValue` to the value given, as a native dialog's `close()` does.
 * @param {string} [returnValue]
 *
 * @method requestClose - Asks it to close, as a native dialog's `requestClose()` does: "cancel" first, then a close that sets `returnValue` to the value given, unless "cancel" is canceled.
 * @param {string} [returnValue]
 *
 * @method show - Opens it non-modally, as a native dialog's `show()` does.
 * @method showModal - Opens it as a modal, as a native dialog's `showModal()` does, with a backdrop and the rest of the page inert.
 */
export default class Drawer extends Dialog {
  /**
   * The snap point it opens at, from `snap-points`. It's the first when this
   * isn't one of them. `snapPoint` is where it is now.
   */
  @property({ attribute: 'snap-point', reflect: true })
  defaultSnapPoint?: string;

  /**
   * Where it rests, as a space-separated list of how much of it shows at each:
   * a fraction of the viewport such as "0.5", a length in "px" or "rem", or a
   * percentage of the viewport, such as "0.4 1" or "148px 100%". A number over 1
   * is pixels. Only with `swipe-direction`, which says which edge they're from.
   */
  @property({ attribute: 'snap-points', reflect: true })
  snapPoints?: string;

  /**
   * Which way a swipe closes it, for a drawer on that edge: "down" for one on
   * the bottom. Without it, it can't be swiped.
   */
  @property({ attribute: 'swipe-direction', reflect: true })
  swipeDirection?: 'down' | 'left' | 'right' | 'up';

  /**
   * The snap point it's at, from `snap-points`. It's set when it's swiped to
   * another, and goes back to `snap-point` when it closes. Set it to move it.
   *
   * @default undefined
   */
  get snapPoint(): string | undefined {
    const tokens = this.#snapPointTokens();
    const snapPoint = this.#snapPoint ?? this.defaultSnapPoint;

    return snapPoint && tokens.includes(snapPoint) ? snapPoint : tokens[0];
  }

  set snapPoint(value: string | undefined) {
    this.#snapPoint = value;
    this.requestUpdate();
  }

  override connectedCallback() {
    super.connectedCallback();
    window.addEventListener('resize', this.#onResize);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener('resize', this.#onResize);
    this.#resizeObserver.disconnect();
    this.#swipe = undefined;
  }

  override firstUpdated() {
    super.firstUpdated();

    const dialog = this.#dialog;

    /* v8 ignore next 3 */
    if (!dialog) {
      return;
    }

    // Its own sheet, after its others, holds where it's swiped or snapped
    // to, so it can change on every move without an update. The page's
    // styles for `::part(dialog)` still win over it.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync("[part~='dialog'] {}");

    const rule = sheet.cssRules[0];

    if (this.shadowRoot && rule instanceof CSSStyleRule) {
      this.shadowRoot.adoptedStyleSheets = [
        ...this.shadowRoot.adoptedStyleSheets,
        sheet,
      ];

      this.#translateRule = rule;
    }

    // On the `<dialog>`, which takes the pointer's capture once a swipe
    // starts, so it gets every move after that.
    dialog.addEventListener('click', this.#onClick, { capture: true });
    dialog.addEventListener('lostpointercapture', this.#onLostPointerCapture);
    dialog.addEventListener('pointercancel', this.#onPointerCancel);
    dialog.addEventListener('pointerdown', this.#onPointerDown);
    dialog.addEventListener('pointermove', this.#onPointerMove);
    dialog.addEventListener('pointerup', this.#onPointerUp);
    this.#resizeObserver.observe(dialog);
  }

  override updated() {
    super.updated();

    const wasOpen = this.#wasOpen;

    this.#wasOpen = this.open;

    if (!this.open) {
      // Back to `snap-point` for next time, as it opens fresh. Only as it
      // closes, so `snapPoint` set while it's closed is where it opens.
      if (wasOpen) {
        this.#snapPoint = undefined;
      }

      this.#swipe = undefined;
      this.#releasedOffset = undefined;
      this.#setSwiping(false);
      this.#translateRule?.style.removeProperty('translate');
      this.#translateRule?.style.removeProperty('--drawer-offset');
      return;
    }

    // Kept where it is from here on, so a change to `snap-point` while it's
    // open waits for it to open again.
    this.#snapPoint ??= this.defaultSnapPoint;

    if (!this.#swipe) {
      this.#moveTo(this.#offsetOf(this.snapPoint));
    }

    // Focus went to the first thing in it that takes focus, as it does in a
    // `<dialog>`. When that's past the viewport's edge, where it peeks out
    // at a snap point, it goes to the `<dialog>` instead, rather than opening
    // it all the way, which would undo the peek. Tab moves on from there.
    const focused = this.querySelector<HTMLElement>(':focus');

    if (!wasOpen && focused && this.#isHidden(focused)) {
      this.#focusDialog();
    }
  }

  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }

  constructor() {
    super();

    // In the constructor rather than as a field, so it's set through Dialog's
    // reactive property instead of shadowing it.
    this.closedby = 'closerequest';

    // First, so `--drawer-offset` is right by the time a consumer's listener
    // starts an animation from it.
    this.addEventListener('cancel', this.#onCancel);
    this.addEventListener('focusin', this.#onFocusIn);
  }

  // While a swipe is what's asking it to close.
  #isSwipeClosing = false;

  // Set after a swipe so the click it ends with, on a button say, is ignored.
  #isSwiped = false;

  // A press that hasn't moved far enough yet to be a swipe, or to be
  // something else.
  #press?: { pointerId: number; x: number; y: number };

  // Where a swipe that asked it to close let go of it, for `--drawer-offset`,
  // until something else moves it or asks it to close.
  #releasedOffset?: number;

  #resizeObserver = new ResizeObserver(() => {
    this.#onResize();
  });

  #snapPoint?: string;

  #swipe?: Swipe;

  #translateRule?: CSSStyleRule;

  #wasOpen = false;

  get #axis(): 'x' | 'y' {
    return this.swipeDirection === 'left' || this.swipeDirection === 'right'
      ? 'x'
      : 'y';
  }

  get #dialog(): HTMLDialogElement | null {
    return this.renderRoot.querySelector('dialog');
  }

  // Toward closing is positive.
  // The snap point that shows the most of it, or none when there are none.
  get #lastPoint(): string | undefined {
    return this.#points().at(-1)?.token;
  }

  get #sign(): number {
    return this.swipeDirection === 'down' || this.swipeDirection === 'right'
      ? 1
      : -1;
  }

  // Its size along the swipe, which `translate` doesn't change.
  get #size(): number {
    const dialog = this.#dialog;

    /* v8 ignore next 3 */
    if (!dialog) {
      return 0;
    }

    return this.#axis === 'x' ? dialog.offsetWidth : dialog.offsetHeight;
  }

  get #viewport(): number {
    return this.#axis === 'x' ? window.innerWidth : window.innerHeight;
  }

  // Asked to close by something other than a swipe, such as Escape, it closes
  // from where it is, not from where an earlier swipe left it.
  #onCancel = (event: Event) => {
    // A file input's "cancel" bubbles to here when its picker is dismissed.
    if (event.target === this && !this.#isSwipeClosing) {
      this.#releasedOffset = undefined;
      this.#moveTo(this.#offsetOf(this.snapPoint));
    }
  };

  // The click a swipe ends with, on whatever it started on, isn't a click.
  // One from the keyboard, which has no `detail`, always is.
  #onClick = (event: MouseEvent) => {
    if (this.#isSwiped && event.detail > 0) {
      event.preventDefault();
      event.stopPropagation();
    }

    this.#isSwiped = false;
  };

  #onFocusIn = (event: FocusEvent) => {
    // Not for the `<dialog>` itself, which is in the shadow root, so the
    // event's target is the host.
    // Not as it opens, when focus moving in is the `<dialog>`'s doing.
    if (
      this.#wasOpen &&
      !this.#swipe &&
      event.target !== this &&
      event.target instanceof HTMLElement
    ) {
      this.#reveal(event.target);
    }
  };

  // After "pointerup" and "pointercancel" both, and when it's closed while
  // it's swiped. A swipe still going is let go of where it started. Only the
  // `<dialog>`'s own loss counts: a touch is captured by what it presses until
  // the swipe takes it over, and that capture's loss bubbles up here too.
  #onLostPointerCapture = (event: PointerEvent) => {
    if (this.#swipe && event.target === event.currentTarget) {
      this.#cancelSwipe();
    }
  };

  // The browser took the touch over, to scroll or zoom.
  #onPointerCancel = () => {
    this.#press = undefined;

    if (this.#swipe) {
      this.#cancelSwipe();
    }
  };

  #onPointerDown = (event: PointerEvent) => {
    this.#isSwiped = false;

    if (
      !this.swipeDirection ||
      !event.isPrimary ||
      event.button !== 0 ||
      event.defaultPrevented ||
      this.#isFromField(event)
    ) {
      return;
    }

    this.#press = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };
  };

  #onPointerMove = (event: PointerEvent) => {
    const press = this.#press;

    if (press?.pointerId === event.pointerId) {
      const along =
        this.#axis === 'x' ? event.clientX - press.x : event.clientY - press.y;

      const across =
        this.#axis === 'x' ? event.clientY - press.y : event.clientX - press.x;

      if (Math.hypot(along, across) < threshold) {
        return;
      }

      this.#press = undefined;

      // Moved across rather than along, so it's not a swipe.
      if (Math.abs(across) > Math.abs(along)) {
        return;
      }

      this.#startSwipe(event, press);
    }

    const swipe = this.#swipe;

    if (swipe?.pointerId !== event.pointerId) {
      return;
    }

    const position = this.#positionOf(event);
    const offset = swipe.offset + (position - swipe.position) * this.#sign;

    swipe.samples = [
      ...swipe.samples.slice(-1),
      { position, time: performance.now() },
    ];

    this.#moveTo(Math.min(Math.max(offset, 0), this.#size));
  };

  #onPointerUp = (event: PointerEvent) => {
    this.#press = undefined;

    const swipe = this.#swipe;

    if (swipe?.pointerId !== event.pointerId) {
      return;
    }

    this.#swipe = undefined;
    this.#isSwiped = true;
    this.#setSwiping(false);
    this.#settle(swipe, this.#positionOf(event));
  };

  #onResize = () => {
    if (this.open && !this.#swipe) {
      this.#moveTo(this.#offsetOf(this.snapPoint));
    }
  };

  #cancelSwipe() {
    this.#swipe = undefined;
    this.#setSwiping(false);
    this.#moveTo(this.#offsetOf(this.snapPoint));
  }

  // Focuses the `<dialog>` itself, as one with nothing in it to focus is.
  #focusDialog() {
    const dialog = this.#dialog;

    /* v8 ignore next 3 */
    if (!dialog) {
      return;
    }

    dialog.tabIndex = -1;
    dialog.focus({ preventScroll: true });
  }

  // Whether the press started on a form field, whose own pointer is for
  // picking, typing or selecting, not for swiping.
  #isFromField(event: PointerEvent) {
    const { currentTarget } = event;
    const path = event.composedPath();

    // Up to the `<dialog>`, which is what's listening.
    return path
      .slice(
        0,
        path.findIndex((target) => target === currentTarget),
      )
      .some((target) => target instanceof Element && target.matches(fields));
  }

  // Whether something in it is past the viewport's edge, where it's moved
  // to a snap point that doesn't show all of it. Measured from the edge of
  // it that shows, so an animation of its `translate` as it opens doesn't
  // count.
  #isHidden(element: HTMLElement) {
    const dialog = this.#dialog;

    /* v8 ignore next 3 */
    if (!dialog) {
      return false;
    }

    const visible = this.#size - this.#offsetOf(this.snapPoint);
    const rect = element.getBoundingClientRect();
    const edge = dialog.getBoundingClientRect();

    // There's a direction, since there are snap points.
    const distance = {
      down: rect.bottom - edge.top,
      left: edge.right - rect.left,
      right: rect.right - edge.left,
      up: edge.bottom - rect.top,
    }[this.swipeDirection as 'down'];

    return distance > visible + 1;
  }

  // Moves it, `offset` pixels from all the way open toward closed.
  #moveTo(offset: number) {
    const rule = this.#translateRule;

    /* v8 ignore next 3 */
    if (!rule) {
      return;
    }

    // On the `<dialog>` rather than the host, whose `style` is the consumer's.
    rule.style.setProperty(
      '--drawer-offset',
      `${(this.#releasedOffset ?? offset) * this.#sign}px`,
    );

    if (offset === 0 && !this.#swipe) {
      rule.style.removeProperty('translate');
      return;
    }

    const distance = `${offset * this.#sign}px`;

    rule.style.setProperty(
      'translate',
      this.#axis === 'x' ? `${distance} 0` : `0 ${distance}`,
    );
  }

  // How far from all the way open it is at a snap point, or at none.
  #offsetOf(snapPoint: string | undefined) {
    let visible = this.#size;

    for (const point of this.#points()) {
      if (point.token === snapPoint) {
        ({ visible } = point);
      }
    }

    return this.#size - visible;
  }

  // How many pixels of it a snap point shows.
  #pixelsOf(token: string) {
    const number = Number.parseFloat(token);

    if (token.endsWith('rem')) {
      return (
        number *
        Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
      );
    }

    if (token.endsWith('%')) {
      return (number / 100) * this.#viewport;
    }

    if (token.endsWith('px') || number > 1) {
      return number;
    }

    return number * this.#viewport;
  }

  // Its snap points, fewest pixels showing first. Without any, it's all the
  // way open.
  #points(): Point[] {
    const size = this.#size;

    const points = this.#snapPointTokens().map((token) => ({
      token,
      visible: Math.min(this.#pixelsOf(token), size),
    }));

    return points.length > 0
      ? points.toSorted((a, b) => a.visible - b.visible)
      : [{ token: undefined, visible: size }];
  }

  #positionOf(event: PointerEvent) {
    return this.#axis === 'x' ? event.clientX : event.clientY;
  }

  // Opens it all the way when something focused in it is past the
  // viewport's edge, so the keyboard isn't somewhere that can't be seen.
  #reveal(element: HTMLElement) {
    if (this.#isHidden(element)) {
      this.#snapTo(this.#lastPoint);
    }
  }

  #setSwiping(isSwiping: boolean) {
    if (isSwiping) {
      this.internals.states.add('swiping');
    } else {
      this.internals.states.delete('swiping');
    }
  }

  // Where a swipe let go of at `position` goes: on to the next snap point
  // when it's flicked, back or on to the nearest when it's not, and closed
  // when it's flicked past the first or let go of well short of it.
  #settle(swipe: Swipe, position: number) {
    const size = this.#size;

    const visible =
      size - (swipe.offset + (position - swipe.position) * this.#sign);

    const velocity = this.#velocityOf(swipe);
    const points = this.#points();
    const [first] = points;

    let target: Point | undefined;

    if (velocity > flickVelocity) {
      target = points.findLast((point) => point.visible < visible - 1);
    } else if (velocity < -flickVelocity) {
      target =
        points.find((point) => point.visible > visible + 1) ?? points.at(-1);
    } else if (first && visible < first.visible * (1 - closeThreshold)) {
      target = undefined;
    } else {
      [target] = points.toSorted(
        (a, b) => Math.abs(a.visible - visible) - Math.abs(b.visible - visible),
      );
    }

    if (target) {
      this.#snapTo(target.token);
      return;
    }

    if (this.closedby !== 'none') {
      this.#releasedOffset = Math.min(Math.max(size - visible, 0), size);
      this.#isSwipeClosing = true;
      this.requestClose();
      this.#isSwipeClosing = false;
    }

    // Kept open, by "cancel" or by `closedby`, so it goes back.
    if (this.#dialog?.open) {
      this.#moveTo(this.#offsetOf(this.snapPoint));
    }
  }

  #snapPointTokens() {
    return this.swipeDirection
      ? (this.snapPoints ?? '')
          .split(/\s+/)
          .filter((token) => /^\d*\.?\d+(px|rem|%)?$/.test(token))
      : [];
  }

  // Moves it to a snap point, and says so when that's another one.
  #snapTo(token: string | undefined) {
    const isChanged = token !== this.snapPoint;

    this.#snapPoint = token;
    this.#releasedOffset = undefined;
    this.#moveTo(this.#offsetOf(token));

    if (isChanged) {
      this.dispatchEvent(
        new Event('snappointchange', { bubbles: true, composed: true }),
      );
    }
  }

  #startSwipe(event: PointerEvent, press: { x: number; y: number }) {
    // A mouse dragged across text has started selecting it. The swipe wins.
    document.getSelection()?.removeAllRanges();

    this.#dialog?.setPointerCapture(event.pointerId);

    const position = this.#axis === 'x' ? press.x : press.y;

    this.#releasedOffset = undefined;

    this.#swipe = {
      offset: this.#offsetOf(this.snapPoint),
      pointerId: event.pointerId,
      position,
      samples: [{ position, time: performance.now() }],
    };

    this.#setSwiping(true);
  }

  // Toward closing, in pixels a millisecond, from its last two moves. A
  // pointer held still before it's let go of isn't moving.
  #velocityOf(swipe: Swipe) {
    const [previous, last] = swipe.samples;

    if (!previous || !last || performance.now() - last.time > stillTime) {
      return 0;
    }

    return (
      ((last.position - previous.position) * this.#sign) /
      Math.max(last.time - previous.time, 1)
    );
  }
}
