import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { styleMap } from 'lit/directives/style-map.js';
import Dialog from './dialog.class.js';
import StringsController, { lightboxStrings } from './library/strings.js';
import styles from './lightbox.styles.js';

// How far, in pixels, a pointer moves before a press is a swipe or a pan
// rather than a tap, and how far a swipe goes before it moves to the next
// image.
const tapDistance = 10;
const swipeDistance = 40;

// How soon, in milliseconds, and how near, in pixels, a second tap is to the
// first for the two to be a double tap.
const doubleTapTime = 300;
const doubleTapDistance = 30;

// How far, in pixels, an arrow key pans a zoomed image.
const panStep = 50;

// What the keyboard is left to, rather than moving between images, when it's
// slotted into an image, such as a field in a caption.
const editable =
  "input, select, textarea, [contenteditable]:not([contenteditable='false'])";

interface Point {
  x: number;
  y: number;
}

// What the pointers on the stage are doing. A press is a tap until it moves,
// then a swipe or, while zoomed, a pan. A second pointer makes it a pinch, and
// what's left once a pinch ends does nothing until every pointer is up.
interface Gesture {
  kind: 'tap' | 'swipe' | 'pan' | 'pinch' | 'done';
  start: Point;
  pan: Point;
  zoom: number;
  distance: number;
}

/**
 * A full-screen image viewer with no visual styles: a modal Dialog that shows
 * one image at a time, with Previous and Next, a counter, and zoom.
 *
 * It's Dialog, so open it with `showModal()`, close it with `close()`, Escape
 * or a `<form method="dialog">`, and listen for "toggle" and "close", as on a
 * `<dialog>`. Set `index` first to open it on an image other than the first.
 *
 * Each slotted element is an image, usually an `<img>` or a `<figure>`.
 * Only the current one is rendered, with the ones either side of it laid out
 * beside it, out of view and `inert`, so they slide in as it's swiped. The rest
 * aren't rendered, so they don't load until they're next to the current one,
 * if they're `loading="lazy"`, and neither focus nor a screenreader can reach
 * them. Like Carousel, `index` is the current image's, from 0, `loop` wraps
 * Previous and Next from one end to the other, and "change" is dispatched
 * when the user moves to another image. The current image is a group named
 * "2 of 5" and so on, which the counter shows too.
 *
 * Swipe, drag, or press the arrow keys to move between images. Zoom with the
 * zoom buttons, the + and - keys, a double tap or double click, a pinch, or the
 * wheel with Ctrl, which is also how a trackpad's pinch arrives. `zoom` is how
 * far in it is, from 1, where the image fits, to `max-zoom`, and "zoomchange"
 * is dispatched when the user changes it. While zoomed, dragging, the wheel and
 * the arrow keys pan the image, kept to its edges, and moving to another
 * image or closing sets `zoom` back to 1.
 *
 * Fitting the image to the stage, laying the images side by side, and moving
 * and scaling them is what it does, so that's functional and done here. Give
 * the dialog a size, which a full-screen one usually takes from the viewport,
 * and style the rest through its parts and `:state(first)`, `:state(last)`,
 * `:state(zoomed)`, `:state(max-zoom)` and `:state(dragging)`.
 *
 * @attr {string} [close-label] - The close button's text and so its accessible name, which it stays when an icon is slotted into `close-icon`. "Close" in English when unset.
 * @attr {'any'|'closerequest'|'none'} [closedby] - Passed to the `<dialog>`. "any" closes it on a click outside it where the browser supports that. Browsers that don't ignore it.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {number} [index=0] - The current image's, from 0.
 * @attr {string} [label] - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {boolean} [loop=false] - Previous and Next, swiping and the arrow keys wrap from one end to the other.
 * @attr {number} [max-zoom=4] - How far in it can zoom, as a multiple of the image's size when it fits. 1 turns zooming off.
 * @attr {boolean} [modal=false] - Opens it as a modal when `open` is set, as `showModal()` does, for a modal opened declaratively. Not on a native `<dialog>`, where `open` always opens a non-modal one. `show()` and `showModal()` open it as they say whatever it is, and a change while it's open waits for it to open again.
 * @attr {string} [next-label] - The next button's text and so its accessible name, which it stays when an icon is slotted into `next-icon`. "Next image" in English when unset.
 * @attr {boolean} [open=false] - Whether it's open. Setting it opens it non-modally, as `open` does on a `<dialog>`, unless `modal` is set.
 * @attr {string} [previous-label] - The previous button's text and so its accessible name, which it stays when an icon is slotted into `previous-icon`. "Previous image" in English when unset.
 * @attr {number} [zoom=1] - How far in it's zoomed, from 1, where the image fits, to `max-zoom`.
 * @attr {string} [zoom-in-label] - The zoom in button's text and so its accessible name, which it stays when an icon is slotted into `zoom-in-icon`. "Zoom in" in English when unset.
 * @attr {string} [zoom-out-label] - The zoom out button's text and so its accessible name, which it stays when an icon is slotted into `zoom-out-icon`. "Zoom out" in English when unset.
 *
 * @slot {Element} - The images
 * @slot {Element} [close-icon] - An icon to show in the close button in place of its text, such as an SVG. The button is still named by its close-label.
 * @slot {Element | string} [label] - Its heading, in place of `label`
 * @slot {Element} [next-icon] - An icon to show in the next button in place of its text, such as an SVG. The button is still named by its next-label.
 * @slot {Element} [previous-icon] - An icon to show in the previous button in place of its text, such as an SVG. The button is still named by its previous-label.
 * @slot {Element} [zoom-in-icon] - An icon to show in the zoom in button in place of its text, such as an SVG. The button is still named by its zoom-in-label.
 * @slot {Element} [zoom-out-icon] - An icon to show in the zoom out button in place of its text, such as an SVG. The button is still named by its zoom-out-label.
 *
 * @csspart close - The button that closes it
 * @csspart counter - Which image this is of how many, such as "2 of 5"
 * @csspart dialog - The native dialog. A modal one's backdrop is its ::backdrop
 * @csspart label - The label
 * @csspart next - The button to the next image
 * @csspart previous - The button to the previous image
 * @csspart slide - Each image's frame: the current one's, and the ones either side of it, out of view
 * @csspart stage - What the images are shown in, swiped, zoomed and panned. It hides what's outside it
 * @csspart toolbar - The counter and the zoom and close buttons
 * @csspart zoom-in - The button that zooms in
 * @csspart zoom-out - The button that zooms out
 *
 * @cssstate dragging - While a pointer swipes, pans or pinches the image, until it's let go of.
 * @cssstate first - While its first image shows.
 * @cssstate last - While its last image shows.
 * @cssstate max-zoom - While it's zoomed in as far as `max-zoom` lets it, which is always when `max-zoom` is 1.
 * @cssstate open - While it's open.
 * @cssstate zoomed - While it's zoomed in past 1.
 *
 * @fires {Event} cancel - When something asks it to close: Escape, a click outside with `closedby="any"`, or `requestClose()`. Cancel it to keep it open, as a native dialog's.
 * @fires {Event} change - When the user moves to another image. Setting `index` doesn't dispatch it.
 * @fires {Event} close - When it closes, as a native dialog's does.
 * @fires {ToggleEvent} toggle - When it opens or closes, as a `ToggleEvent` with `oldState` and `newState` that doesn't bubble, as a popover's does.
 * @fires {Event} zoomchange - When the user zooms in or out: on each button press, key press and wheel step, and when a pinch is let go of. Setting `zoom` doesn't dispatch it.
 *
 * @prop {string} returnValue - The `<dialog>`'s, so `close(returnValue)` and a `<form method="dialog">` set it the way they do natively.
 * @prop {(index: number, total: number) => string} slideLabel - Names the current image, and is the counter's text, from its index and how many images there are. "1 of 3" and so on in English when unset.
 *
 * @readonly
 * @prop {Element[]} slides - Its images, in order.
 *
 * @method close - Closes it, setting `returnValue` to the value given, as a native dialog's `close()` does.
 * @param {string} [returnValue]
 *
 * @method requestClose - Asks it to close, as a native dialog's `requestClose()` does: "cancel" first, then a close that sets `returnValue` to the value given, unless "cancel" is canceled.
 * @param {string} [returnValue]
 *
 * @method show - Opens it non-modally, as a native dialog's `show()` does, whether or not `modal` is set. The rest of the page stays interactive.
 * @method showModal - Opens it as a modal, as a native dialog's `showModal()` does, whether or not `modal` is set.
 */
export default class Lightbox extends Dialog {
  // Manual, so only the current image and the ones either side of it are
  // rendered, each in a frame of its own, without Lightbox setting anything
  // on them. Every slot is assigned by Lightbox, its named ones included.
  static override shadowRootOptions: ShadowRootInit = {
    ...Dialog.shadowRootOptions,
    slotAssignment: 'manual',
  };

  /**
   * The close button's text and so its accessible name, which it stays when
   * an icon is slotted into `close-icon`. "Close" in English when unset.
   */
  @property({ attribute: 'close-label', reflect: true })
  closeLabel?: string;

  /**
   * The current image's, from 0.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  index = 0;

  /**
   * Previous and Next, swiping and the arrow keys wrap from one end to the
   * other.
   */
  @property({ reflect: true, type: Boolean })
  loop = false;

  /**
   * How far in it can zoom, as a multiple of the image's size when it fits. 1
   * turns zooming off.
   */
  @property({
    attribute: 'max-zoom',
    reflect: true,
    type: Number,
    useDefault: true,
  })
  maxZoom = 4;

  /**
   * The next button's text and so its accessible name, which it stays when an
   * icon is slotted into `next-icon`. "Next image" in English when unset.
   */
  @property({ attribute: 'next-label', reflect: true })
  nextLabel?: string;

  /**
   * The previous button's text and so its accessible name, which it stays
   * when an icon is slotted into `previous-icon`. "Previous image" in English
   * when unset.
   */
  @property({ attribute: 'previous-label', reflect: true })
  previousLabel?: string;

  /**
   * Names the current image, and is the counter's text, from its index and
   * how many images there are. "1 of 3" and so on in English when unset.
   */
  @property({ attribute: false })
  slideLabel: (index: number, total: number) => string = (index, total) =>
    this.#strings.value.lightboxSlide(index, total);

  /**
   * How far in it's zoomed, from 1, where the image fits, to `max-zoom`.
   */
  @property({ type: Number, useDefault: true })
  zoom = 1;

  /**
   * The zoom in button's text and so its accessible name, which it stays when
   * an icon is slotted into `zoom-in-icon`. "Zoom in" in English when unset.
   */
  @property({ attribute: 'zoom-in-label', reflect: true })
  zoomInLabel?: string;

  /**
   * The zoom out button's text and so its accessible name, which it stays
   * when an icon is slotted into `zoom-out-icon`. "Zoom out" in English when
   * unset.
   */
  @property({ attribute: 'zoom-out-label', reflect: true })
  zoomOutLabel?: string;

  // Children rather than what's slotted, since what's slotted is up to
  // Lightbox. Children with a `slot` are the label and the buttons' icons.
  get slides(): Element[] {
    return [...this.children].filter((child) => !child.slot);
  }

  override connectedCallback() {
    super.connectedCallback();

    this.#observer.observe(this, {
      attributeFilter: ['slot'],
      childList: true,
      subtree: true,
    });

    this.slideCount = this.slides.length;
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer.disconnect();
  }

  // Each frame is laid out beside the current one, which way depending on
  // which way the page reads, so Previous's is on the left in a left-to-right
  // first in a slotted image that takes it, or else to the close button.
  protected override focusContent(): void {
    super.focusContent();

    if (!this.querySelector(':focus')) {
      this.#closeElementRef.value?.focus();
    }
  }

  // page and on the right in a right-to-left one.
  protected override renderContent(): TemplateResult {
    const strings = this.#strings.value;
    const closeLabel = this.closeLabel ?? strings.lightboxClose;
    const nextLabel = this.nextLabel ?? strings.lightboxNext;
    const previousLabel = this.previousLabel ?? strings.lightboxPrevious;
    const zoomInLabel = this.zoomInLabel ?? strings.lightboxZoomIn;
    const zoomOutLabel = this.zoomOutLabel ?? strings.lightboxZoomOut;
    const slideLabel = this.slideLabel(this.index, this.slideCount);
    const side = this.isRtl ? -1 : 1;

    return html`<div part="toolbar">
        <!-- The counter and the zoom and close buttons -->
        <div aria-hidden="true" part="counter">
          <!-- Which image this is of how many, such as "2 of 5" -->
          ${this.slideCount > 0 ? slideLabel : ''}
        </div>

        <button
          aria-disabled=${this.#canZoomOut ? 'false' : 'true'}
          aria-label=${zoomOutLabel}
          part="zoom-out"
          type="button"
          @click=${this.#onZoomOutClick}
        >
          <!-- The button that zooms out -->
          <slot name="zoom-out-icon">
            <!--
              An icon to show in the zoom out button in place of its text, such as an SVG. The button is still named by its zoom-out-label.
              @type {Element}
            -->
            ${zoomOutLabel}
          </slot>
        </button>

        <button
          aria-disabled=${this.#canZoomIn ? 'false' : 'true'}
          aria-label=${zoomInLabel}
          part="zoom-in"
          type="button"
          @click=${this.#onZoomInClick}
        >
          <!-- The button that zooms in -->
          <slot name="zoom-in-icon">
            <!--
              An icon to show in the zoom in button in place of its text, such as an SVG. The button is still named by its zoom-in-label.
              @type {Element}
            -->
            ${zoomInLabel}
          </slot>
        </button>

        <button
          aria-label=${closeLabel}
          part="close"
          type="button"
          @click=${this.#onCloseClick}
          ${ref(this.#closeElementRef)}
        >
          <!-- The button that closes it -->
          <slot name="close-icon">
            <!--
              An icon to show in the close button in place of its text, such as an SVG. The button is still named by its close-label.
              @type {Element}
            -->
            ${closeLabel}
          </slot>
        </button>
      </div>

      <div
        aria-live="polite"
        data-test="stage"
        part="stage"
        @dragstart=${this.#onDragStart}
        @lostpointercapture=${this.#onPointerEnd}
        @pointercancel=${this.#onPointerEnd}
        @pointerdown=${this.#onPointerDown}
        @pointermove=${this.#onPointerMove}
        @pointerup=${this.#onPointerEnd}
        @wheel=${this.#onWheel}
        ${ref(this.#stageElementRef)}
      >
        <!-- What the images are shown in, swiped, zoomed and panned. It hides what's outside it -->
        <div
          inert
          part="slide"
          style=${styleMap({
            '--lightbox-offset': String(-side),
            '--lightbox-swipe': `${this.swipe}px`,
          })}
        >
          <!-- Each image's frame: the current one's, and the ones either side of it, out of view -->
          <slot ${ref(this.#previousSlotElementRef)}>
            <!--
              The images
              @type {Element}
            -->
          </slot>
        </div>

        <div
          aria-label=${ifDefined(this.slideCount > 0 ? slideLabel : undefined)}
          data-test="current"
          part="slide"
          role="group"
          style=${styleMap({
            '--lightbox-offset': '0',
            '--lightbox-swipe': `${this.swipe}px`,
            '--lightbox-x': `${this.panX}px`,
            '--lightbox-y': `${this.panY}px`,
            '--lightbox-zoom': String(this.zoom),
          })}
        >
          <slot ${ref(this.#currentSlotElementRef)}>
            <!--
              The images
              @type {Element}
            -->
          </slot>
        </div>

        <div
          inert
          part="slide"
          style=${styleMap({
            '--lightbox-offset': String(side),
            '--lightbox-swipe': `${this.swipe}px`,
          })}
        >
          <slot ${ref(this.#nextSlotElementRef)}>
            <!--
              The images
              @type {Element}
            -->
          </slot>
        </div>
      </div>

      ${
        this.slideCount > 1
          ? html`<button
                aria-disabled=${this.#isFirst ? 'true' : 'false'}
                aria-label=${previousLabel}
                part="previous"
                type="button"
                @click=${this.#onPreviousClick}
              >
                <!-- The button to the previous image -->
                <slot name="previous-icon">
                  <!--
                    An icon to show in the previous button in place of its text, such as an SVG. The button is still named by its previous-label.
                    @type {Element}
                  -->
                  ${previousLabel}
                </slot>
              </button>

              <button
                aria-disabled=${this.#isLast ? 'true' : 'false'}
                aria-label=${nextLabel}
                part="next"
                type="button"
                @click=${this.#onNextClick}
              >
                <!-- The button to the next image -->
                <slot name="next-icon">
                  <!--
                    An icon to show in the next button in place of its text, such as an SVG. The button is still named by its next-label.
                    @type {Element}
                  -->
                  ${nextLabel}
                </slot>
              </button>`
          : ''
      }`;
  }

  override updated() {
    super.updated();
    this.#assignSlots();
    this.#indexShown = this.index;
    this.#zoomShown = this.zoom;
    this.#setState('dragging', this.isDragging);
    this.#setState('first', this.#isFirst);
    this.#setState('last', this.#isLast);
    this.#setState('max-zoom', !this.#canZoomIn);
    this.#setState('zoomed', this.#canZoomOut);
  }

  // Kept to an image that exists and a zoom it can show, however they were
  // set. Moving to another image or closing zooms back out.
  override willUpdate(changes: PropertyValues) {
    super.willUpdate(changes);

    this.isRtl = getComputedStyle(this).direction === 'rtl';

    this.index = Math.min(
      Math.max(Math.round(this.index), 0),
      Math.max(this.slideCount - 1, 0),
    );

    this.maxZoom = Math.max(this.maxZoom, 1);

    if (
      (this.#indexShown !== undefined && this.index !== this.#indexShown) ||
      (changes.has('open') && !this.open)
    ) {
      this.zoom = 1;
    }

    this.zoom = Math.min(Math.max(this.zoom, 1), this.maxZoom);

    if (this.zoom === 1) {
      this.panX = 0;
      this.panY = 0;
    }

    // Zoomed from the middle, as the zoom buttons zoom, when it's set rather
    // than zoomed at a point.
    if (changes.has('zoom') && !this.#isZoomingAt) {
      const ratio = this.zoom / this.#zoomShown;
      this.#pan({ x: this.panX * ratio, y: this.panY * ratio });
    }
  }

  // Focus goes where Dialog would put it, an `[autofocus]` element or the

  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }

  constructor() {
    super();
    this.addEventListener('keydown', this.#onKeyDown);
  }

  // Whether a pointer is swiping, panning or pinching.
  @state()
  private isDragging = false;

  // Read once an update, so the frames are laid out the way the page reads.
  @state()
  private isRtl = false;

  // Where the zoomed image is, in pixels from where it fits in the middle.
  @state()
  private panX = 0;

  @state()
  private panY = 0;

  // Rendered from, and set when the children change.
  @state()
  private slideCount = 0;

  // How far, in pixels, a swipe has moved the images across.
  @state()
  private swipe = 0;

  #closeElementRef = createRef<HTMLButtonElement>();

  #currentSlotElementRef = createRef<HTMLSlotElement>();

  #gesture?: Gesture;

  // The index of the image last rendered, so moving to another can zoom
  // back out.
  #indexShown?: number;

  // Set while a zoom keeps a point in place, which pans it as well.
  #isZoomingAt = false;

  #lastTap?: { point: Point; time: number };

  #nextSlotElementRef = createRef<HTMLSlotElement>();

  #observer = new MutationObserver(() => {
    this.slideCount = this.slides.length;
    this.requestUpdate();
  });

  #pointers = new Map<number, Point>();

  #previousSlotElementRef = createRef<HTMLSlotElement>();

  #stageElementRef = createRef<HTMLDivElement>();

  #strings = new StringsController(this, lightboxStrings);

  // The zoom the current image was last rendered at, which its size on the
  // page is measured at.
  #zoomShown = 1;

  get #canZoomIn() {
    return this.zoom < this.maxZoom;
  }

  get #canZoomOut() {
    return this.zoom > 1;
  }

  get #isFirst() {
    return !this.loop && this.index === 0;
  }

  get #isLast() {
    return !this.loop && this.index >= this.slideCount - 1;
  }

  get #next() {
    return this.#neighbor(1);
  }

  get #previous() {
    return this.#neighbor(-1);
  }

  #onCloseClick = () => {
    this.close();
  };

  // So dragging an image swipes it rather than dragging it out of the page.
  #onDragStart = (event: DragEvent) => {
    event.preventDefault();
  };

  // Listened for on the host, so the keys work wherever focus is in it.
  #onKeyDown = (event: KeyboardEvent) => {
    const [target] = event.composedPath();

    if (
      !this.open ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      (target instanceof Element && target.matches(editable))
    ) {
      return;
    }

    const isZoomed = this.zoom > 1;

    // The arrow keys move the view, so the image moves the other way. Left
    // and right go to the image on that side when it isn't zoomed, which is
    // the next one in a right-to-left page.
    const keys: Record<string, (() => void) | undefined> = {
      ArrowDown: isZoomed ? () => this.#panBy(0, -panStep) : undefined,
      ArrowLeft: isZoomed
        ? () => this.#panBy(panStep, 0)
        : () => this.#step(this.isRtl ? 1 : -1),
      ArrowRight: isZoomed
        ? () => this.#panBy(-panStep, 0)
        : () => this.#step(this.isRtl ? -1 : 1),
      ArrowUp: isZoomed ? () => this.#panBy(0, panStep) : undefined,
      End: () => this.#go(this.slideCount - 1),
      Home: () => this.#go(0),
      '+': () => this.#zoomIn(),
      '-': () => this.#zoomOut(),
      '0': () => this.#zoomTo(1),
      '=': () => this.#zoomIn(),
    };

    const action = keys[event.key];

    if (action) {
      event.preventDefault();
      action();
    }
  };

  #onNextClick = () => {
    this.#step(1);
  };

  #onPointerDown = (event: PointerEvent) => {
    const stage = this.#stageElementRef.value;

    if (!stage || event.button !== 0) {
      return;
    }

    stage.setPointerCapture(event.pointerId);

    const point = { x: event.clientX, y: event.clientY };
    this.#pointers.set(event.pointerId, point);

    // Only a press with nothing else on the stage starts something new.
    if (this.#pointers.size === 1) {
      this.#gesture = {
        distance: 0,
        kind: 'tap',
        pan: { x: this.panX, y: this.panY },
        start: point,
        zoom: this.zoom,
      };
    } else if (this.#pointers.size === 2 && this.maxZoom > 1) {
      const [first, second] = [...this.#pointers.values()] as [Point, Point];

      this.swipe = 0;
      this.isDragging = true;

      this.#gesture = {
        distance: Math.hypot(second.x - first.x, second.y - first.y),
        kind: 'pinch',
        pan: { x: this.panX, y: this.panY },
        start: this.#fromCenter(midpoint(first, second)),
        zoom: this.zoom,
      };
    }
  };

  #onPointerEnd = (event: PointerEvent) => {
    if (!this.#pointers.delete(event.pointerId)) {
      return;
    }

    const gesture = this.#gesture;

    if (!gesture) {
      return;
    }

    if (gesture.kind === 'pinch') {
      gesture.kind = 'done';
      this.isDragging = this.#pointers.size > 0;

      if (this.zoom !== gesture.zoom) {
        this.#dispatchZoomChange();
      }

      return;
    }

    if (this.#pointers.size > 0) {
      return;
    }

    this.#gesture = undefined;

    if (gesture.kind === 'tap' && event.type === 'pointerup') {
      this.#onTap({ x: event.clientX, y: event.clientY }, event.timeStamp);
    } else if (gesture.kind === 'swipe') {
      // A canceled swipe, such as one the browser took over, slides back.
      void this.#endSwipe(
        event.type === 'pointerup' ? event.clientX - gesture.start.x : 0,
      );
    } else {
      this.isDragging = false;
    }
  };

  #onPointerMove = (event: PointerEvent) => {
    const gesture = this.#gesture;

    if (!gesture || !this.#pointers.has(event.pointerId)) {
      return;
    }

    const point = { x: event.clientX, y: event.clientY };
    this.#pointers.set(event.pointerId, point);

    if (gesture.kind === 'pinch') {
      const [first, second] = [...this.#pointers.values()] as [Point, Point];
      const distance = Math.hypot(second.x - first.x, second.y - first.y);

      // What was under the pointers' midpoint when the pinch started stays
      // under it as it zooms and moves.
      this.#zoomAt(
        this.#fromCenter(midpoint(first, second)),
        (gesture.zoom * distance) / Math.max(gesture.distance, 1),
        { pan: gesture.pan, point: gesture.start, zoom: gesture.zoom },
      );

      return;
    }

    const x = point.x - gesture.start.x;
    const y = point.y - gesture.start.y;

    if (gesture.kind === 'tap') {
      if (Math.hypot(x, y) < tapDistance) {
        return;
      }

      gesture.kind = this.zoom > 1 ? 'pan' : 'swipe';
      this.isDragging = true;
    }

    if (gesture.kind === 'pan') {
      this.#pan({ x: gesture.pan.x + x, y: gesture.pan.y + y });
    } else if (gesture.kind === 'swipe') {
      // Toward an image that isn't there, it gives a little, then stops.
      const target = this.#neighbor(this.#directionOf(x));
      this.swipe = target ? x : x / 3;
    }
  };

  #onPreviousClick = () => {
    this.#step(-1);
  };

  // Ctrl and the wheel zoom, as a trackpad's pinch does, which arrives as one.
  // Otherwise the wheel pans what's zoomed and leaves the rest alone.
  #onWheel = (event: WheelEvent) => {
    if (event.ctrlKey) {
      event.preventDefault();

      const zoom = this.zoom;

      this.#zoomAt(
        this.#fromCenter({ x: event.clientX, y: event.clientY }),
        zoom * Math.exp(-event.deltaY / 100),
      );

      if (this.zoom !== zoom) {
        this.#dispatchZoomChange();
      }
    } else if (this.zoom > 1) {
      event.preventDefault();
      this.#panBy(-event.deltaX, -event.deltaY);
    }
  };

  #onZoomInClick = () => {
    this.#zoomIn();
  };

  #onZoomOutClick = () => {
    this.#zoomOut();
  };

  // Only the current image and the ones either side of it are assigned, each
  // to its frame, and the rest aren't rendered. The label and the icons go to
  // the slots their `slot` names, as they would without manual assignment.
  #assignSlots() {
    for (const slot of this.renderRoot.querySelectorAll<HTMLSlotElement>(
      'slot[name]',
    )) {
      slot.assign(
        ...[...this.children].filter((child) => child.slot === slot.name),
      );
    }

    const current = this.slides.at(this.index);
    const next = this.#next;

    // With two images that loop, the other one is on both sides, and an
    // element can only be in one slot, so it's on the side swiped toward.
    const previous = this.#previous === next ? undefined : this.#previous;

    this.#previousSlotElementRef.value?.assign(...(previous ? [previous] : []));
    this.#nextSlotElementRef.value?.assign(...(next ? [next] : []));
    this.#currentSlotElementRef.value?.assign(...(current ? [current] : []));
  }

  // 1 for a swipe toward the next image, -1 toward the previous: right to
  // left in a left-to-right page, the other way in a right-to-left one.
  #directionOf(x: number) {
    return x < 0 === this.isRtl ? -1 : 1;
  }

  #dispatchZoomChange() {
    this.dispatchEvent(
      new Event('zoomchange', { bubbles: true, composed: true }),
    );
  }

  // Far enough, and toward an image that's there, the swipe moves to it, and
  // the images slide the rest of the way from where they were let go of. Not
  // far enough, they slide back. Either way, how they slide is up to the
  // page's styles.
  async #endSwipe(x: number) {
    const stage = this.#stageElementRef.value;
    const direction = this.#directionOf(x);

    if (stage && Math.abs(x) >= swipeDistance && this.#neighbor(direction)) {
      // The image swiped to is in the middle frame now, so the frames are
      // moved back by a frame's width, which leaves it where it was.
      this.swipe = x + direction * (this.isRtl ? -1 : 1) * stage.clientWidth;
      this.#step(direction);
      await this.updateComplete;

      // A layout between the two, so a transition the page puts on the
      // frames starts from there.
      stage.getBoundingClientRect();
    }

    this.swipe = 0;
    this.isDragging = false;
  }

  // Where a point on the page is from the middle of the stage, which is where
  // a fitted image's middle is.
  #fromCenter(point: Point): Point {
    const rect = this.#stageElementRef.value?.getBoundingClientRect();

    /* v8 ignore next 3 */
    if (!rect) {
      return point;
    }

    return {
      x: point.x - rect.left - rect.width / 2,
      y: point.y - rect.top - rect.height / 2,
    };
  }

  // What the user's buttons, keys and swipes do. Nothing past either end, or
  // on the current image.
  #go(index: number) {
    if (index < 0 || index >= this.slideCount || index === this.index) {
      return;
    }

    this.index = index;
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  // The image `direction` away from the current one, wrapping with `loop`.
  #neighbor(direction: number) {
    const slides = this.slides;
    let index = this.index + direction;

    if (this.loop) {
      index = (index + slides.length) % slides.length;
    }

    return index === this.index ? undefined : slides[index];
  }

  #onTap(point: Point, time: number) {
    const last = this.#lastTap;

    const isDouble =
      last &&
      time - last.time <= doubleTapTime &&
      Math.hypot(point.x - last.point.x, point.y - last.point.y) <=
        doubleTapDistance;

    if (!isDouble) {
      this.#lastTap = { point, time };
      return;
    }

    this.#lastTap = undefined;

    const zoom = this.zoom;

    this.#zoomAt(
      this.#fromCenter(point),
      zoom > 1 ? 1 : Math.min(2, this.maxZoom),
    );

    if (this.zoom !== zoom) {
      this.#dispatchZoomChange();
    }
  }

  // Kept so the zoomed image's edges don't come inside the stage's, and in
  // the middle along an axis where it's smaller than the stage.
  #pan({ x, y }: Point, zoom = this.zoom) {
    const stage = this.#stageElementRef.value;
    const slide = this.slides.at(this.index);

    if (!stage || !slide || zoom <= 1) {
      this.panX = 0;
      this.panY = 0;
      return;
    }

    // Measured at the zoom it's shown at, and scaled to the one it's going
    // to.
    const rect = slide.getBoundingClientRect();
    const scale = zoom / this.#zoomShown;
    const maxX = Math.max(0, (rect.width * scale - stage.clientWidth) / 2);
    const maxY = Math.max(0, (rect.height * scale - stage.clientHeight) / 2);

    // `+ 0` so -0 isn't rendered as "-0px".
    this.panX = Math.min(Math.max(x, -maxX), maxX) + 0;
    this.panY = Math.min(Math.max(y, -maxY), maxY) + 0;
  }

  #panBy(x: number, y: number) {
    this.#pan({ x: this.panX + x, y: this.panY + y });
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.internals.states.add(state);
    } else {
      this.internals.states.delete(state);
    }
  }

  // Previous and Next: 1 is the next image, -1 the previous, wrapping with
  // `loop`.
  #step(direction: number) {
    const count = this.slideCount;

    this.#go(
      this.loop
        ? (this.index + direction + count) % count
        : this.index + direction,
    );
  }

  // Keeps what was at `point`, from the stage's middle, there as it zooms,
  // given where the image was and how far it was zoomed when that was where
  // `from.point` was. A zoom from now is from where it is now.
  #zoomAt(
    point: Point,
    value: number,
    from?: { pan: Point; point: Point; zoom: number },
  ) {
    const start = from ?? {
      pan: { x: this.panX, y: this.panY },
      point,
      zoom: this.zoom,
    };

    let zoom = Math.min(Math.max(value, 1), this.maxZoom);

    // Near enough to fitting is fitting, so a pinch that ends a hair over 1
    // isn't left zoomed.
    if (zoom < 1.01) {
      zoom = 1;
    }

    const scale = zoom / start.zoom;

    this.#isZoomingAt = true;
    this.zoom = zoom;

    this.#pan(
      {
        x: point.x - (start.point.x - start.pan.x) * scale,
        y: point.y - (start.point.y - start.pan.y) * scale,
      },
      zoom,
    );

    void this.updateComplete.then(() => {
      this.#isZoomingAt = false;
    });
  }

  // The zoom buttons and keys go a whole step at a time, from the middle.
  #zoomIn() {
    this.#zoomTo(Math.floor(this.zoom) + 1);
  }

  #zoomOut() {
    this.#zoomTo(Math.ceil(this.zoom) - 1);
  }

  #zoomTo(value: number) {
    const zoom = this.zoom;
    this.#zoomAt({ x: 0, y: 0 }, value);

    if (this.zoom !== zoom) {
      this.#dispatchZoomChange();
    }
  }
}

function midpoint(first: Point, second: Point): Point {
  return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
}
