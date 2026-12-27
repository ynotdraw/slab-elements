import { html, type CSSResultGroup, type CSSResultOrNative } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createRef, ref } from 'lit/directives/ref.js';
import LitElement from './library/lit-element.js';
import { ResizeObserver } from './library/browser-classes.js';
import slab from './library/version.js';
import isDragging from './library/is-dragging.js';
import required from './library/required.js';
import styles from './scroll-area.styles.js';

type Axis = 'x' | 'y';

// How long after the last "scroll" Scroll Area stops matching
// `:state(scrolling)`.
const scrollingDelay = 150;

/**
 * A scroll area with no visual styles: a scrolling region whose scrollbars
 * are elements you style, rather than the browser's.
 *
 * What's slotted scrolls inside its viewport, which scrolls natively. The
 * wheel, touch, the keyboard, find in page, `scrollIntoView()` and a
 * screenreader all scroll it as they would any scrolling element, and scroll
 * snapping and `overscroll-behavior` on the viewport work as usual. Only the
 * browser's own scrollbars are hidden, and a scrollbar for each direction it
 * overflows in is shown over its edge instead. Drag a scrollbar's thumb to
 * scroll, or press its track to jump there. The scrollbars are hidden from
 * screenreaders, which scroll the viewport without them, as they do a
 * native scrollbar.
 *
 * The viewport is a region named by `label`. While it overflows, it's in the
 * tab sequence, so a keyboard user can focus it and scroll it with the arrow
 * keys, Page Up, Page Down, Home, End and Space, as they can a native
 * scrolling element.
 *
 * `scrollTop`, `scrollLeft`, `scrollWidth`, `scrollHeight`, `scrollTo()` and
 * `scrollBy()` are the viewport's, and it dispatches the viewport's "scroll"
 * and "scrollend", so a Scroll Area is scrolled from code as a native
 * scrolling element is.
 *
 * Give it a size, such as a `block-size` or a `max-block-size`, or it grows to
 * fit what's in it and never scrolls. Style the scrollbars through their
 * parts, and show or hide them through `:state(scrolling)`, `:hover` and the
 * `:state(overflow-*)` states, such as only while it's scrolled or hovered.
 *
 * @attr {string} label - Names the region that scrolls.
 *
 * @slot {Node} - What scrolls
 *
 * @csspart content - What's scrolled, which sizes itself to what's slotted
 * @csspart corner - Where the scrollbars meet, while both are shown
 * @csspart horizontal - The horizontal scrollbar and its thumb
 * @csspart scrollbar - Each scrollbar, the track its thumb moves along. It's hidden while there's nothing to scroll that way.
 * @csspart thumb - Each scrollbar's thumb, sized by how much of what's in the viewport is in view. It moves in its scrollbar's padding box, so give the scrollbar a border, not padding, to inset it.
 * @csspart vertical - The vertical scrollbar and its thumb
 * @csspart viewport - The region that scrolls
 *
 * @cssstate dragging - While the user drags its thumb.
 * @cssstate overflow-x - While what's in it is wider than its viewport.
 * @cssstate overflow-x-end - While there's more to scroll to toward the inline end, such as for a fade at that edge.
 * @cssstate overflow-x-start - While there's more to scroll back to toward the inline start.
 * @cssstate overflow-y - While what's in it is taller than its viewport.
 * @cssstate overflow-y-end - While there's more to scroll to below.
 * @cssstate overflow-y-start - While there's more to scroll back to above.
 * @cssstate scrolling - While it scrolls, and for a moment after, for scrollbars that show only then.
 *
 * @fires {Event} scroll - As its viewport scrolls, however it's scrolled. Like a native "scroll", it doesn't bubble.
 * @fires {Event} scrollend - When its viewport stops scrolling, in browsers that dispatch a native "scrollend". It doesn't bubble.
 *
 * @readonly
 * @prop scrollHeight - The viewport's `scrollHeight`: the height of what's in it, including what's scrolled out of view.
 *
 * @prop scrollLeft - The viewport's `scrollLeft`: how far it's scrolled from the left. It's zero or less in a right-to-left Scroll Area, as natively.
 * @prop scrollTop - The viewport's `scrollTop`: how far it's scrolled from the top.
 *
 * @readonly
 * @prop scrollWidth - The viewport's `scrollWidth`: the width of what's in it, including what's scrolled out of view.
 *
 * @method scrollBy - Scrolls the viewport by an amount, as a native element's `scrollBy()` does: by `options`, such as `{ top: 100, behavior: 'smooth' }`, or by `x` and `y` pixels.
 * @param {[options?: ScrollToOptions] | [x: number, y: number]} parameters
 *
 * @method scrollTo - Scrolls the viewport to a place, as a native element's `scrollTo()` does: to `options`, such as `{ top: 0, behavior: 'smooth' }`, or to `x` and `y` pixels.
 * @param {[options?: ScrollToOptions] | [x: number, y: number]} parameters
 */
export default class ScrollArea extends LitElement {
  /**
   * Names the region that scrolls.
   */
  @property({ reflect: true })
  @required
  label?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * The viewport's `scrollHeight`: the height of what's in it, including
   * what's scrolled out of view.
   */
  override get scrollHeight() {
    return this.#viewportElementRef.value?.scrollHeight ?? 0;
  }

  /**
   * The viewport's `scrollLeft`: how far it's scrolled from the left. It's
   * zero or less in a right-to-left Scroll Area, as natively.
   */
  override get scrollLeft() {
    return this.#viewportElementRef.value?.scrollLeft ?? 0;
  }

  override set scrollLeft(value: number) {
    if (this.#viewportElementRef.value) {
      this.#viewportElementRef.value.scrollLeft = value;
    }
  }

  /**
   * The viewport's `scrollTop`: how far it's scrolled from the top.
   */
  override get scrollTop() {
    return this.#viewportElementRef.value?.scrollTop ?? 0;
  }

  override set scrollTop(value: number) {
    if (this.#viewportElementRef.value) {
      this.#viewportElementRef.value.scrollTop = value;
    }
  }

  /**
   * The viewport's `scrollWidth`: the width of what's in it, including what's
   * scrolled out of view.
   */
  override get scrollWidth() {
    return this.#viewportElementRef.value?.scrollWidth ?? 0;
  }

  override connectedCallback() {
    super.connectedCallback();

    // Observed again when it's moved, after `disconnectedCallback()` stopped
    // observing. The first time, `firstUpdated()` does it, once there's a
    // viewport.
    if (this.hasUpdated) {
      this.#observe();
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.#scrollingTimeout);
    this.#resizeObserver.disconnect();
    this.#setState('scrolling', false);
  }

  override firstUpdated() {
    this.#observe();
  }

  override render() {
    // The viewport is put in the tab sequence, and the scrollbars shown, as
    // it overflows, by `#measure()` rather than by rendering, since what it
    // measures changes as the user scrolls.
    //
    // The scrollbars are hidden from screenreaders. A native scrollbar isn't
    // something a screenreader reads, and the viewport scrolls itself as a
    // screenreader moves through what's in it. They aren't focusable either.
    // The viewport is, and scrolls with the keyboard natively.
    return html`<div
        aria-label=${ifDefined(this.label)}
        part="viewport"
        role="region"
        @scroll=${this.#onScroll}
        @scrollend=${this.#onScrollEnd}
        ${ref(this.#viewportElementRef)}
      >
        <!-- The region that scrolls -->
        <div part="content" ${ref(this.#contentElementRef)}>
          <!-- What's scrolled, which sizes itself to what's slotted -->
          <!-- What scrolls -->
          <slot @slotchange=${this.#onSlotChange}>
            <!--
              What scrolls
              @type {Node}
            -->
          </slot>
        </div>
      </div>

      <div
        aria-hidden="true"
        data-axis="y"
        part="scrollbar vertical"
        @lostpointercapture=${this.#onLostPointerCapture}
        @pointerdown=${this.#onScrollbarPointerDown}
        @pointermove=${this.#onScrollbarPointerMove}
        @wheel=${this.#onScrollbarWheel}
        ${ref(this.#verticalScrollbarElementRef)}
      >
        <div part="thumb vertical" ${ref(this.#verticalThumbElementRef)}></div>
      </div>

      <div
        aria-hidden="true"
        data-axis="x"
        part="scrollbar horizontal"
        @lostpointercapture=${this.#onLostPointerCapture}
        @pointerdown=${this.#onScrollbarPointerDown}
        @pointermove=${this.#onScrollbarPointerMove}
        @wheel=${this.#onScrollbarWheel}
        ${ref(this.#horizontalScrollbarElementRef)}
      >
        <div
          part="thumb horizontal"
          ${ref(this.#horizontalThumbElementRef)}
        ></div>
      </div>

      <div aria-hidden="true" part="corner">
        <!-- Where the scrollbars meet, while both are shown -->
      </div>`;
  }

  /**
   * Scrolls the viewport by an amount, as a native element's `scrollBy()`
   * does: by `options`, such as `{ top: 100, behavior: 'smooth' }`, or by
   * `x` and `y` pixels.
   */
  override scrollBy(
    ...parameters: [options?: ScrollToOptions] | [x: number, y: number]
  ) {
    this.#viewportElementRef.value?.scrollBy(
      ...(parameters as [number, number]),
    );
  }

  /**
   * Scrolls the viewport to a place, as a native element's `scrollTo()` does:
   * to `options`, such as `{ top: 0, behavior: 'smooth' }`, or to `x` and `y`
   * pixels.
   */
  override scrollTo(
    ...parameters: [options?: ScrollToOptions] | [x: number, y: number]
  ) {
    this.#viewportElementRef.value?.scrollTo(
      ...(parameters as [number, number]),
    );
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

  #contentElementRef = createRef<HTMLDivElement>();

  // Where a drag of a thumb started, along its scrollbar in pixels, and where
  // the viewport was scrolled to then. `ratio` is how far the viewport
  // scrolls for each pixel the thumb moves.
  #drag?: {
    axis: Axis;
    pointerId: number;
    position: number;
    ratio: number;
    scroll: number;
    scrollbar: HTMLElement;
  };

  #horizontalScrollbarElementRef = createRef<HTMLDivElement>();

  #horizontalThumbElementRef = createRef<HTMLDivElement>();

  #internals: ElementInternals;

  // The viewport, what's in it, and each slotted element. The content
  // wrapper grows with what's slotted taller, but not with what's slotted
  // wider than it, which only the slotted element's own size says.
  #resizeObserver = new ResizeObserver(() => {
    this.#measure();
  });

  #scrollingTimeout?: ReturnType<typeof setTimeout>;

  #verticalScrollbarElementRef = createRef<HTMLDivElement>();

  #verticalThumbElementRef = createRef<HTMLDivElement>();

  #viewportElementRef = createRef<HTMLDivElement>();

  // A right-to-left viewport starts on the right, and its `scrollLeft` runs
  // from zero there to less than zero at the far left.
  get #isRtl() {
    return getComputedStyle(this).direction === 'rtl';
  }

  #onLostPointerCapture = (event: PointerEvent) => {
    if (event.pointerId !== this.#drag?.pointerId) {
      return;
    }

    this.#drag = undefined;
    this.#setState('dragging', false);
  };

  #onScroll = () => {
    this.#measure();
    this.#setState('scrolling', true);

    // Not "scrollend", which not every browser has, so `:state(scrolling)`
    // ends everywhere.
    clearTimeout(this.#scrollingTimeout);

    this.#scrollingTimeout = setTimeout(() => {
      this.#setState('scrolling', false);
    }, scrollingDelay);

    // A native "scroll" neither bubbles nor composes, so the viewport's
    // never leaves the shadow root.
    this.dispatchEvent(new Event('scroll'));
  };

  // A press on a thumb drags it. A press elsewhere on its track jumps the
  // thumb there, centered on the pointer, and drags it from there, as a
  // native scrollbar does on most platforms.
  #onScrollbarPointerDown = (event: PointerEvent) => {
    const scrollbar = event.currentTarget as HTMLElement;
    const thumb = scrollbar.firstElementChild as HTMLElement;
    const viewport = this.#viewportElementRef.value;

    /* v8 ignore next 3 */
    if (!viewport) {
      return;
    }

    // One drag at a time, so a second finger doesn't take over the first's.
    if (
      event.button !== 0 ||
      isDragging(this.#drag?.scrollbar, this.#drag?.pointerId)
    ) {
      return;
    }

    // So a drag doesn't select text on its way, and the viewport doesn't lose
    // focus to a scrollbar that can't take it.
    event.preventDefault();

    const axis = scrollbar.dataset.axis as Axis;
    const isX = axis === 'x';
    const position = isX ? event.clientX : event.clientY;
    const max = this.#maxScroll(viewport, axis);
    const travel = this.#travel(scrollbar, thumb, axis);

    // At least a pixel, so a thumb as big as its track doesn't divide by zero.
    const ratio = max / Math.max(travel, 1);

    if (event.target !== thumb) {
      const track = scrollbar.getBoundingClientRect();
      const thumbSize = isX ? thumb.offsetWidth : thumb.offsetHeight;
      const offset = position - (isX ? track.left : track.top) - thumbSize / 2;

      // Natively, the viewport's `scrollLeft` is negative in a right-to-left
      // Scroll Area, and runs from `-max` at the left to 0 at the right.
      const start = isX && this.#isRtl ? -max : 0;
      const scroll = start + offset * ratio;

      if (isX) {
        viewport.scrollLeft = scroll;
      } else {
        viewport.scrollTop = scroll;
      }
    }

    scrollbar.setPointerCapture(event.pointerId);

    this.#drag = {
      axis,
      pointerId: event.pointerId,
      position,
      ratio,
      scroll: isX ? viewport.scrollLeft : viewport.scrollTop,
      scrollbar,
    };

    this.#setState('dragging', true);
  };

  #onScrollbarPointerMove = (event: PointerEvent) => {
    const viewport = this.#viewportElementRef.value;

    if (event.pointerId !== this.#drag?.pointerId || !viewport) {
      return;
    }

    const isX = this.#drag.axis === 'x';
    const position = isX ? event.clientX : event.clientY;

    const scroll =
      this.#drag.scroll + (position - this.#drag.position) * this.#drag.ratio;

    if (isX) {
      viewport.scrollLeft = scroll;
    } else {
      viewport.scrollTop = scroll;
    }
  };

  // The scrollbars aren't in the viewport, so the wheel over one would
  // scroll the page rather than the viewport, which it does over a native
  // scrollbar.
  #onScrollbarWheel = (event: WheelEvent) => {
    event.preventDefault();

    this.#viewportElementRef.value?.scrollBy({
      left: event.deltaX,
      top: event.deltaY,
    });
  };

  // Only where the browser has "scrollend".
  #onScrollEnd = () => {
    this.dispatchEvent(new Event('scrollend'));
  };

  #onSlotChange = () => {
    this.#observe();
    this.#measure();
  };

  // How far the viewport can scroll along an axis.
  #maxScroll(viewport: HTMLElement, axis: Axis) {
    return axis === 'x'
      ? viewport.scrollWidth - viewport.clientWidth
      : viewport.scrollHeight - viewport.clientHeight;
  }

  // Sizes and moves the thumbs, and sets the `:state(overflow-*)` states,
  // which show the scrollbars the viewport needs.
  #measure() {
    const viewport = this.#viewportElementRef.value;

    /* v8 ignore next 3 */
    if (!viewport) {
      return;
    }

    const x = this.#measureAxis(viewport, 'x');
    const y = this.#measureAxis(viewport, 'y');

    this.#setState('overflow-x', x.isOverflowing);
    this.#setState('overflow-x-start', x.isOverflowing && !x.isAtStart);
    this.#setState('overflow-x-end', x.isOverflowing && !x.isAtEnd);
    this.#setState('overflow-y', y.isOverflowing);
    this.#setState('overflow-y-start', y.isOverflowing && !y.isAtStart);
    this.#setState('overflow-y-end', y.isOverflowing && !y.isAtEnd);

    // Focusable only while there's something to scroll, as a browser that
    // puts a scrolling element in the tab sequence itself does.
    if (x.isOverflowing || y.isOverflowing) {
      viewport.tabIndex = 0;
    } else {
      viewport.removeAttribute('tabindex');
    }
  }

  // Measures an axis, and sizes and moves its scrollbar's thumb.
  #measureAxis(viewport: HTMLElement, axis: Axis) {
    const isX = axis === 'x';

    const scrollbar = isX
      ? this.#horizontalScrollbarElementRef.value
      : this.#verticalScrollbarElementRef.value;

    const thumb = isX
      ? this.#horizontalThumbElementRef.value
      : this.#verticalThumbElementRef.value;

    const max = this.#maxScroll(viewport, axis);

    // Scrolled as a distance from the start, whichever direction it reads in.
    const scrolled = Math.abs(isX ? viewport.scrollLeft : viewport.scrollTop);

    // A pixel's leeway each way, for what's in it ending between pixels,
    // which can round to a scroll size a pixel more than the viewport's, and
    // for scrolling that ends between pixels.
    const measurement = {
      isAtEnd: scrolled > max - 1,
      isAtStart: scrolled < 1,
      isOverflowing: max > 1,
    };

    /* v8 ignore next 3 */
    if (!scrollbar || !thumb) {
      return measurement;
    }

    if (!measurement.isOverflowing) {
      return measurement;
    }

    const client = isX ? viewport.clientWidth : viewport.clientHeight;
    const content = isX ? viewport.scrollWidth : viewport.scrollHeight;
    const track = isX ? scrollbar.clientWidth : scrollbar.clientHeight;

    // As much of the track as there is of what's in the viewport in view.
    // A thumb's `min-block-size` or `min-inline-size` can make it bigger.
    const size = (track * client) / content;

    if (isX) {
      thumb.style.inlineSize = `${size}px`;
    } else {
      thumb.style.blockSize = `${size}px`;
    }

    const travel = this.#travel(scrollbar, thumb, axis);

    // Never past the end of its track, while scrolling overshoots, such as
    // when Safari bounces at the end.
    const offset = Math.min(scrolled / max, 1) * travel;

    // A thumb starts at its track's inline start, which is its right in a
    // right-to-left Scroll Area, so it moves left from there.
    const x = this.#isRtl ? -offset : offset;

    thumb.style.translate = isX ? `${x}px 0` : `0 ${offset}px`;

    return measurement;
  }

  // Watches what the scrollbars depend on: the viewport, what's in it, and
  // what's slotted.
  #observe() {
    const viewport = this.#viewportElementRef.value;
    const content = this.#contentElementRef.value;

    /* v8 ignore next 3 */
    if (!viewport || !content) {
      return;
    }

    this.#resizeObserver.disconnect();
    this.#resizeObserver.observe(viewport);
    this.#resizeObserver.observe(content);

    for (const element of this.children) {
      this.#resizeObserver.observe(element);
    }
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // How far a thumb can move along its track, in pixels.
  #travel(scrollbar: HTMLElement, thumb: HTMLElement, axis: Axis) {
    return axis === 'x'
      ? scrollbar.clientWidth - thumb.offsetWidth
      : scrollbar.clientHeight - thumb.offsetHeight;
  }
}
