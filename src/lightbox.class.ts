import {
  html,
  isServer,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from 'lit/directives/style-map.js';
import { MutationObserver, ResizeObserver } from './library/browser-classes.js';
import Dialog from './dialog.class.js';
import announce from './library/announce.js';
import isWebKit from './library/is-webkit.js';
import spokenText from './library/spoken-text.js';
import StringsController, { lightboxStrings } from './library/strings.js';
import styles from './lightbox.styles.js';

// What an image's slot is named, before its index, when a server rendered it.
const slideSlot = 'slab-slide-';

// How far, in pixels, a pointer moves before a press is a drag rather than a
// tap.
const tapDistance = 10;

// How long, in milliseconds, the images go without scrolling before they've
// come to rest.
const settleDelay = 100;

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

// What a press is left to, rather than zooming on the second, when it's
// slotted into an image, such as a link in a caption.
const pressable = `a[href], audio[controls], button, summary, video[controls], ${editable}`;

// What the arrow keys are left to: a caret, or seeking.
const ownsKeys = `audio[controls], video[controls], ${editable}`;

// How much of a slide, as a fraction of its height, Page Up and Page Down
// scroll, which leaves a little of what was in view to read on from.
const pageStep = 0.9;

interface Point {
  x: number;
  y: number;
}

// What the pointers on the stage are doing. A press is a tap until it moves,
// then a pan while zoomed, and otherwise the browser's to scroll. A second
// pointer makes it a pinch, and what's left once a pinch ends does nothing
// until every pointer is up.
interface Gesture {
  kind: 'tap' | 'pan' | 'pinch' | 'done';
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
 * Each one is in a frame as wide as the stage, one after another in a scroll
 * snap container, so swiping scrolls to the next one and snaps it into place,
 * as Carousel's slides do. Only the current one can be reached: the others
 * are `inert`, so neither focus nor a screenreader reaches them, and they're
 * out of view, so `loading="lazy"` ones load as they come near. Like Carousel, `index` is the current image's, from 0, `loop` wraps
 * Previous and Next from one end to the other, and "change" is dispatched
 * when the user moves to another image. The current image is a group named
 * "2 of 5" and so on, which the counter shows too.
 *
 * A slide can be anything, such as a video, a PDF or a page of text. By default
 * it's treated as an image: fitted to the stage, then scaled and panned.
 * `data-zoom="none"` on a slide says it isn't one: the zoom buttons are disabled
 * while it's the current one, and the keys pressed in it and the gestures on it
 * are its own. It scrolls in its frame when it's larger than the frame, by touch,
 * the wheel, and the Up, Down, Page Up and Page Down keys. Name it with
 * `aria-label`, which is announced as the user moves to it, since what's in it
 * isn't read out whole.
 *
 * Moving to another slide or closing pauses any audio or video in the one that
 * was showing that isn't muted, as nothing could reach it to stop it.
 *
 * Swipe, scroll, or press the arrow keys to move between images. Zoom with the
 * zoom buttons, the + and - keys, a double tap or double click, a pinch, or the
 * wheel with Ctrl, which is also how a trackpad's pinch arrives. `zoom` is how
 * far in it is, from 1, where the image fits, to `max-zoom`, and "zoomchange"
 * is dispatched when the user changes it. While zoomed, a drag, the wheel and
 * the arrow keys pan the image instead, kept to its edges, and moving to another
 * image or closing sets `zoom` back to 1.
 *
 * Fitting the images to the stage, laying them side by side to scroll between,
 * and moving and scaling them is what it does, so that's functional and done here. Give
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
 * @slot {Element} - The images. Set data-zoom="none" on one that isn't zoomed, such as a video, a PDF or a page of text.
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
 * @csspart image - What's in a frame, scaled and moved as the current image is zoomed and panned
 * @csspart label - The label
 * @csspart next - The button to the next image
 * @csspart previous - The button to the previous image
 * @csspart scrollable - The frame of a slide with data-zoom="none", which scrolls when the slide is larger than it
 * @csspart stage - The scroll snap container the images are swiped across, zoomed and panned in
 * @csspart toolbar - The counter and the zoom and close buttons
 * @csspart zoom-in - The button that zooms in
 * @csspart zoom-out - The button that zooms out
 *
 * @cssstate dragging - While a pointer pans or pinches the image, until it's let go of.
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
    return [...this.children].filter(
      ({ slot }) => !slot || slot.startsWith(slideSlot),
    );
  }

  override connectedCallback() {
    super.connectedCallback();

    this.#observer.observe(this, {
      attributeFilter: ['data-zoom', 'slot'],
      childList: true,
      subtree: true,
    });

    this.slideCount = this.slides.length;
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer.disconnect();
    clearTimeout(this.#settleTimeout);
  }

  // Focus goes where Dialog would put it, an `[autofocus]` element or the
  // first in a slotted image that takes it, or else to the close button.
  protected override focusContent(): void {
    super.focusContent();

    if (!this.querySelector(':focus')) {
      this.#closeElementRef.value?.focus();
    }
  }

  protected override renderContent(): TemplateResult {
    const strings = this.#strings.value;
    const closeLabel = this.closeLabel ?? strings.lightboxClose;
    const nextLabel = this.nextLabel ?? strings.lightboxNext;
    const previousLabel = this.previousLabel ?? strings.lightboxPrevious;
    const zoomInLabel = this.zoomInLabel ?? strings.lightboxZoomIn;
    const zoomOutLabel = this.zoomOutLabel ?? strings.lightboxZoomOut;
    const slideLabel = this.slideLabel(this.index, this.slideCount);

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
        tabindex="0"
        @dragstart=${this.#onDragStart}
        @keydown=${this.#onUserScroll}
        @lostpointercapture=${this.#onLostPointerCapture}
        @pointercancel=${this.#onPointerEnd}
        @pointerdown=${this.#onPointerDown}
        @pointermove=${this.#onPointerMove}
        @pointerup=${this.#onPointerEnd}
        @scroll=${this.#onScroll}
        @touchmove=${{ handleEvent: this.#onTouchMove, passive: false }}
        @wheel=${this.#onWheel}
        ${ref(this.#stageElementRef)}
      >
        <!-- The scroll snap container the images are swiped across, zoomed and panned in -->
        ${repeat(
          Array.from({ length: this.slideCount }, (_, index) => index),
          (index) => index,
          (index) => this.#renderSlide(index),
        )}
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
    this.#followCurrentSlide();

    // Instantly as it opens, or when the images change, so it opens on the
    // current one rather than scrolling to it in front of the user.
    // Otherwise by the stage's `scroll-behavior`.
    const isOpening = this.open && !this.#wasOpen;

    if (isOpening || this.slideCount !== this.#slideCountShown) {
      this.#scrollTo(this.index, 'instant');
    } else if (this.index !== this.#indexShown) {
      this.#scrollTo(this.index);
    }

    this.#slideCountShown = this.slideCount;
    this.#wasOpen = this.open;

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

    this.isRtl = !isServer && getComputedStyle(this).direction === 'rtl';

    this.index = Math.min(
      Math.max(Math.round(this.index), 0),
      Math.max(this.slideCount - 1, 0),
    );

    this.maxZoom = Math.max(this.maxZoom, 1);

    const indexShown = this.#indexShown;
    const isMoving = indexShown !== undefined && this.index !== indexShown;

    if (isMoving || (changes.has('open') && !this.open)) {
      this.zoom = 1;
    }

    // What had focus is about to be inert, which would drop focus out of
    // Lightbox and its keys with it.
    if (isMoving && this.#frames()[indexShown]?.matches(':focus-within')) {
      this.#stageElementRef.value?.focus({ preventScroll: true });
    }

    this.zoom = Math.min(Math.max(this.zoom, 1), this.#maxZoom);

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

  // Whether the current slide is larger than its frame, for one that scrolls
  // in it.
  @state()
  private isOverflowing = false;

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

  #closeElementRef = createRef<HTMLButtonElement>();

  // The slide last shown, for its media to be paused and its size followed.
  #currentSlide?: Element;

  #gesture?: Gesture;

  // The index of the image last rendered, so moving to another can zoom
  // back out.
  #indexShown?: number;

  // Set while a zoom keeps a point in place, which pans it as well.
  #isZoomingAt = false;

  #lastTap?: { point: Point; time: number };

  #observer = new MutationObserver(() => {
    this.slideCount = this.slides.length;
    this.requestUpdate();
  });

  #pointers = new Map<number, Point>();

  // A slide's size can change at any time, as a PDF's pages load.
  #resizeObserver = new ResizeObserver(() => {
    const frame = this.#frames()[this.index];

    this.isOverflowing =
      frame !== undefined &&
      !this.#isZoomable &&
      (frame.scrollHeight > frame.clientHeight ||
        frame.scrollWidth > frame.clientWidth);
  });

  // The image Lightbox is scrolling to, until the stage reaches it or the
  // user scrolls it instead, so a smooth scroll that starts late isn't taken
  // for the user's.
  #scrollingTo?: number;

  #settleTimeout?: ReturnType<typeof setTimeout>;

  // How many images there were, and whether it was open, when it last
  // rendered.
  #slideCountShown?: number;

  #stageElementRef = createRef<HTMLDivElement>();

  #strings = new StringsController(this, lightboxStrings);

  #wasOpen = false;

  // The zoom the current image was last rendered at, which its size on the
  // page is measured at.
  #zoomShown = 1;

  get #canZoomIn() {
    return this.zoom < this.#maxZoom;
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

  get #isZoomable() {
    return isZoomable(this.slides.at(this.index));
  }

  // As far as the current slide can be zoomed, which is not at all when it
  // isn't zoomed.
  get #maxZoom() {
    return this.#isZoomable ? this.maxZoom : 1;
  }

  #onCloseClick = () => {
    this.close();
  };

  // So dragging an image pans it rather than dragging it out of the page.
  #onDragStart = (event: DragEvent) => {
    if (this.#isZoomable) {
      event.preventDefault();
    }
  };

  // Listened for on the host, so the keys work wherever focus is in it.
  #onKeyDown = (event: KeyboardEvent) => {
    const path = event.composedPath();
    const [target] = path;
    const slide = this.slides.at(this.index);

    // Pressed in a slide that isn't zoomed, whose keys are its own. Its frame's
    // are Lightbox's.
    const isInSlide =
      !this.#isZoomable && slide !== undefined && path.includes(slide);

    if (
      !this.open ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      isInSlide ||
      (target instanceof Element && target.matches(ownsKeys))
    ) {
      return;
    }

    const isZoomed = this.zoom > 1;

    // The arrow keys move the view, so the image moves the other way. Left
    // and right go to the image on that side when it isn't zoomed, which is
    // the next one in a right-to-left page. A slide that's never
    // zoomed scrolls instead, when there's more of it than its frame shows.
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
      ...(!this.#isZoomable && this.#scrollKeys()),
    };

    const action = keys[event.key];

    if (action) {
      event.preventDefault();
      action();
    }
  };

  // Only the stage's own. A touch is captured by what it starts on, which loses
  // it to the stage once it's a drag.
  #onLostPointerCapture = (event: PointerEvent) => {
    if (event.target === event.currentTarget) {
      this.#onPointerEnd(event);
    }
  };

  #onNextClick = () => {
    this.#step(1);
  };

  #onPointerDown = (event: PointerEvent) => {
    const stage = this.#stageElementRef.value;

    this.#onUserScroll();

    if (!stage || event.button !== 0 || !this.#isZoomable) {
      return;
    }

    // A first pointer, so any still here went up where the stage couldn't hear
    // it.
    if (event.isPrimary) {
      this.#pointers.clear();
    }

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

      this.isDragging = true;

      for (const pointerId of this.#pointers.keys()) {
        stage.setPointerCapture(pointerId);
      }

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

    // A press on a link or button in the image is only that.
    const isPressable = event
      .composedPath()
      .some((target) => target instanceof Element && target.matches(pressable));

    if (gesture.kind === 'tap' && event.type === 'pointerup' && !isPressable) {
      this.#onTap({ x: event.clientX, y: event.clientY }, event.timeStamp);
    }

    this.isDragging = false;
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

      // Not zoomed, a drag is the browser's, to scroll between images.
      gesture.kind = this.zoom > 1 ? 'pan' : 'done';
      this.isDragging = gesture.kind === 'pan';

      // Only once it's a drag, since a captured pointer's click goes to the
      // stage rather than to a link or button in the image.
      if (this.isDragging) {
        this.#stageElementRef.value?.setPointerCapture(event.pointerId);
      }
    }

    if (gesture.kind === 'pan') {
      this.#pan({ x: gesture.pan.x + x, y: gesture.pan.y + y });
    }
  };

  #onPreviousClick = () => {
    this.#step(-1);
  };

  // Swiping, scrolling and the scrollbar all move between images. A scroll
  // that hasn't stopped for a moment hasn't come to rest. Not "scrollend",
  // which not every browser has, so one path works everywhere.
  #onScroll = () => {
    this.#scheduleSettle();
  };

  // The current image is the one the stage comes to rest on.
  #onSettle = () => {
    const stage = this.#stageElementRef.value;

    // Not while it's closed, where the stage has no size and every frame is
    // as near as any other.
    if (!stage || stage.clientWidth === 0) {
      return;
    }

    const container = stage.getBoundingClientRect();
    let nearest = this.index;
    let nearestDistance = Infinity;

    for (const [index, frame] of this.#frames().entries()) {
      const rect = frame.getBoundingClientRect();

      const distance = Math.abs(
        this.isRtl ? rect.right - container.right : rect.left - container.left,
      );

      if (distance < nearestDistance) {
        nearest = index;
        nearestDistance = distance;
      }
    }

    if (nearest === this.#scrollingTo) {
      this.#scrollingTo = undefined;
    }

    if (nearest !== this.index && this.#scrollingTo === undefined) {
      this.index = nearest;
      this.#announceSlide();

      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  };

  // Two fingers are a pinch, which is Lightbox's, rather than the start of a
  // scroll, which the browser would take over. Not passive, so it can say so.
  // On a slide that isn't zoomed they're the browser's, to zoom the page.
  #onTouchMove = (event: TouchEvent) => {
    if (event.touches.length > 1 && this.#isZoomable) {
      event.preventDefault();
    }
  };

  // A swipe, the wheel, or a key takes the stage from where Lightbox was
  // taking it.
  #onUserScroll = () => {
    this.#scrollingTo = undefined;
  };

  // Ctrl and the wheel zoom, as a trackpad's pinch does, which arrives as one.
  // Otherwise the wheel pans what's zoomed and leaves the rest alone. Over a
  // slide that isn't zoomed it's the browser's, to scroll it or zoom the page.
  #onWheel = (event: WheelEvent) => {
    this.#onUserScroll();

    if (!this.#isZoomable) {
      return;
    }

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

  // Safari's VoiceOver doesn't announce the images scrolling in their live
  // region, since nothing is added to it, so in WebKit the image is announced
  // as the user moves to it. From the stage rather than the document, since
  // everything outside a modal dialog is inert.
  //
  // A slide that isn't zoomed is announced here in every browser, by its name
  // alone. Its frame is out of the live region, which would read a whole
  // document, and again as what's in it changes.
  #announceSlide() {
    const slide = this.slides.at(this.index);

    if (slide && (!this.#isZoomable || isWebKit())) {
      announce(
        [
          this.slideLabel(this.index, this.slideCount),
          this.#isZoomable
            ? spokenText(slide)
            : (slide.ariaLabel ?? slide.getAttribute('title')),
        ]
          .filter(Boolean)
          .join(', '),
        { source: this.#stageElementRef.value },
      );
    }
  }

  // Each image is assigned to its own frame's slot, in order. The label and
  // the icons go to the slots their `slot` names, as they would without
  // manual assignment.
  //
  // A server can't ask for manual assignment, so there each image is given its
  // slot's name instead.
  #assignSlots() {
    if (this.shadowRoot?.slotAssignment !== 'manual') {
      for (const [index, slot] of this.#slots().entries()) {
        slot.name = `${slideSlot}${index}`;
      }

      for (const [index, slide] of this.slides.entries()) {
        const name = `${slideSlot}${index}`;

        // Setting it at all is a change to `#observer`, which would assign
        // them again.
        if (slide.slot !== name) {
          slide.slot = name;
        }
      }

      return;
    }

    for (const slot of this.renderRoot.querySelectorAll<HTMLSlotElement>(
      'slot[name]',
    )) {
      slot.assign(
        ...[...this.children].filter((child) => child.slot === slot.name),
      );
    }

    const slides = this.slides;

    for (const [index, slot] of this.#slots().entries()) {
      slot.assign(...slides.slice(index, index + 1));
    }
  }

  #dispatchZoomChange() {
    this.dispatchEvent(
      new Event('zoomchange', { bubbles: true, composed: true }),
    );
  }

  // Pauses what the slide that was showing was playing, once it's inert or
  // hidden and so can't be stopped, and follows the size of the one that
  // shows now.
  #followCurrentSlide() {
    const slide = this.slides.at(this.index);
    const previous = this.#currentSlide;

    if (previous && this.#wasOpen && (!this.open || previous !== slide)) {
      pauseMedia(previous);
    }

    if (previous !== slide) {
      this.#currentSlide = slide;
      this.#resizeObserver.disconnect();

      const frame = this.#frames()[this.index];

      if (slide && frame) {
        this.#resizeObserver.observe(slide);
        this.#resizeObserver.observe(frame);
      }
    }
  }

  // The frames, one for each image, in order.
  #frames() {
    return [
      ...this.renderRoot.querySelectorAll<HTMLElement>("[part~='slide']"),
    ];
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

  // What the user's buttons and keys do. Nothing past either end, or
  // on the current image.
  #go(index: number) {
    if (index < 0 || index >= this.slideCount || index === this.index) {
      return;
    }

    this.index = index;
    this.#announceSlide();
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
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

  // Each image is in a frame of its own, as wide as the stage, and only the
  // current one isn't inert.
  #renderSlide(index: number) {
    const isCurrent = index === this.index;
    const isScrollable = !isZoomable(this.slides[index]);

    return html`<div
      aria-label=${this.slideLabel(index, this.slideCount)}
      aria-live=${ifDefined(isScrollable ? 'off' : undefined)}
      data-test=${isCurrent ? 'current' : 'slide'}
      ?inert=${!isCurrent}
      part=${isScrollable ? 'slide scrollable' : 'slide'}
      role="group"
      tabindex=${ifDefined(isCurrent && isScrollable && this.isOverflowing ? 0 : undefined)}
    >
      <!--
        Each image's frame, one after another, which the stage snaps to
        @part scrollable - The frame of a slide with data-zoom="none", which scrolls when the slide is larger than it
      -->
      <div
        part="image"
        style=${styleMap(
          isCurrent
            ? {
                '--lightbox-x': `${this.panX}px`,
                '--lightbox-y': `${this.panY}px`,
                '--lightbox-zoom': String(this.zoom),
              }
            : {},
        )}
      >
        <!-- What's in a frame, scaled and moved as the current image is zoomed and panned -->
        <slot>
          <!--
            The images. Set data-zoom="none" on one that isn't zoomed, such as a video, a PDF or a page of text.
            @type {Element}
          -->
        </slot>
      </div>
    </div>`;
  }

  #scheduleSettle() {
    clearTimeout(this.#settleTimeout);
    this.#settleTimeout = setTimeout(this.#onSettle, settleDelay);
  }

  // What the keys that scroll do in a slide that isn't zoomed, from anywhere
  // in Lightbox, so it can be read without a pointer. At once, as a held key
  // repeats.
  #scrollKeys(): Record<string, (() => void) | undefined> {
    const frame = this.#frames()[this.index];

    if (!frame || !this.isOverflowing) {
      return {};
    }

    const page = frame.clientHeight * pageStep;

    const scroll = (top: number) => () => {
      frame.scrollBy({ behavior: 'instant', top });
    };

    return {
      ArrowDown: scroll(panStep),
      ArrowUp: scroll(-panStep),
      PageDown: scroll(page),
      PageUp: scroll(-page),
    };
  }

  // Scrolls as far as the frame is from where the stage is now, which is the
  // same whichever way the page reads. To that offset rather than by that
  // distance, as "scroll-snap-stop: always" stops a scroll by a distance at
  // the next frame in Chromium. `behavior` is left to the stage's
  // `scroll-behavior` unless it's given, so it's smooth unless the user
  // prefers reduced motion.
  #scrollTo(index: number, behavior?: ScrollBehavior) {
    const stage = this.#stageElementRef.value;
    const frame = this.#frames()[index];

    if (!stage || !frame) {
      return;
    }

    this.#scrollingTo = index;

    const scroll = () => {
      const container = stage.getBoundingClientRect();
      const rect = frame.getBoundingClientRect();

      stage.scrollTo({
        behavior,
        left:
          stage.scrollLeft +
          (this.isRtl
            ? rect.right - container.right
            : rect.left - container.left),
      });
    };

    if (behavior === 'instant') {
      scroll();
    } else {
      // Not until the next frame. WebKit loses track of a smooth scroll back to
      // the start that begins as the page changes. It shows the first image
      // but takes the stage to still be at the one before, so it draws and
      // hit-tests the wrong part of it.
      requestAnimationFrame(() => {
        // Unless there's been another since, or the user has scrolled.
        if (this.#scrollingTo === index) {
          scroll();
        }
      });
    }

    this.#scheduleSettle();
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.internals.states.add(state);
    } else {
      this.internals.states.delete(state);
    }
  }

  // The frames' slots, one for each image, in order.
  #slots() {
    return this.#frames().flatMap((frame) => [
      ...frame.querySelectorAll('slot'),
    ]);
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

    let zoom = Math.min(Math.max(value, 1), this.#maxZoom);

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

// Only what's heard, so a muted, looping clip is still playing when the user
// comes back to it.
function pauseMedia(slide: Element) {
  for (const media of [slide, ...slide.querySelectorAll('audio, video')]) {
    if (media instanceof HTMLMediaElement && !media.muted) {
      media.pause();
    }
  }
}

// Whether a slide is scaled and panned, as an image is. By its attribute, since
// a server has no `HTMLElement` to check for before reading `dataset`.
function isZoomable(slide: Element | undefined) {
  // eslint-disable-next-line unicorn/dom-node-dataset
  return slide?.getAttribute('data-zoom') !== 'none';
}
