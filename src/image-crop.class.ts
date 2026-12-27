import {
  html,
  nothing,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { styleMap } from 'lit/directives/style-map.js';
import LitElement from './library/lit-element.js';
import slab from './library/version.js';
import isDragging from './library/is-dragging.js';
import StringsController, { imageCropStrings } from './library/strings.js';
import styles from './image-crop.styles.js';

// Above the class, since an element already on the page upgrades while the
// class is defined, and its field initializers read these.

// Which edges a handle moves: top, right, bottom and left. "move" is the crop
// area itself, which moves whole.
type Handle = 'e' | 'n' | 'ne' | 'nw' | 's' | 'se' | 'sw' | 'w';

interface Rect {
  height: number;
  width: number;
  x: number;
  y: number;
}

const empty: Rect = { height: 0, width: 0, x: 0, y: 0 };

// The fewest image pixels across either side of the crop area can be, so its
// handles never pile up on one another. A smaller image's own size is the
// least.
const minimumSize = 10;

// How much of the image the crop area covers when it loads, so it's plain
// there's an area and what's outside it.
const startingCoverage = 0.8;

const corners: { handle: Handle; part: string }[] = [
  { handle: 'nw', part: 'top-left' },
  { handle: 'ne', part: 'top-right' },
  { handle: 'se', part: 'bottom-right' },
  { handle: 'sw', part: 'bottom-left' },
];

/**
 * An image with an area on it to crop to, with no visual styles. The area is
 * moved by dragging it, and resized by dragging its edges and corners or with
 * the keyboard. `toCanvas()` draws what's in it.
 *
 * `src`, `alt` and `crossorigin` are the image's, as on a native `<img>`.
 * When the image loads, the area covers most of it, centered, and it
 * dispatches "load". `naturalWidth` and `naturalHeight` are the image's own
 * size once it has.
 *
 * `crop` is the area, as a `DOMRectReadOnly` in the image's own pixels, not
 * the pixels it's shown at, so it's the same however big the image is shown.
 * Set it to a `DOMRectInit`, such as `{ x: 0, y: 0, width: 400, height: 300
 * }`, to move the area from code. It's kept inside the image, and to its
 * `aspect-ratio`. Set before the image loads, it's where the area starts.
 *
 * `aspect-ratio` keeps the area to a width over a height, as CSS's
 * `aspect-ratio` does, such as "1" for a square or "16 / 9". Without it, the
 * area takes any shape. Changing it puts the area back where it starts.
 *
 * Each part of the area holds a visually hidden range input, which is what's
 * focused and what a screenreader reads. The area's own is named "Crop area"
 * and reads its size and where it is. The arrow keys move it, Page Up and
 * Page Down move it up and down further, and Home and End move it to either
 * side. Each edge's input is named for its edge, such as "Top edge", and its
 * value is where that edge is. The arrow keys move the edge, Page Up and Page
 * Down further, and Home and End to as far as it goes either way. A step is
 * one hundredth of the image's width or height, and ten for Page Up and Page
 * Down. The corners are only dragged, since the edges already cover them.
 *
 * Style it through its parts: the `image`, the `selection` that's the area,
 * and a `handle` on each edge and corner, which also has a part for where it
 * is, such as `top` or `top-left`. What's outside the area is the image
 * itself, so shade it with a `box-shadow` on the selection and the host's
 * `overflow: hidden`. The handles' inputs are focused rather than the
 * handles, so while one has visible focus its handle, or the selection, has a
 * `focus-visible` part for a focus ring.
 *
 * @attr {string} [alt] - The image's alternative text, as a native `<img>`'s `alt`.
 * @attr {number} [aspect-ratio] - Keeps the area to a width over a height, such as "1" or "16 / 9", as CSS's `aspect-ratio` does. The property is that ratio as a number, or `undefined` when the area takes any shape.
 * @attr {string} [bottom-label] - Names the bottom edge's input. "Bottom edge" in English when unset.
 * @attr {string} [crop-label] - Names the area's input. "Crop area" in English when unset.
 * @attr {'anonymous'|'use-credentials'} [crossorigin] - Fetches the image with CORS, as a native `<img>`'s `crossorigin` does, so `toCanvas()` can draw one from another origin without tainting the canvas.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {string} [left-label] - Names the left edge's input. "Left edge" in English when unset.
 * @attr {string} [right-label] - Names the right edge's input. "Right edge" in English when unset.
 * @attr {string} [src] - The image's URL, as a native `<img>`'s `src`.
 * @attr {string} [top-label] - Names the top edge's input. "Top edge" in English when unset.
 *
 * @csspart bottom - The bottom edge's handle
 * @csspart bottom-left - The bottom left corner's handle
 * @csspart bottom-right - The bottom right corner's handle
 * @csspart container - Around the image and the area on it
 * @csspart focus-visible - The selection or handle whose input has visible focus
 * @csspart handle - Each edge's and corner's handle, which is dragged to resize the area
 * @csspart image - The image
 * @csspart left - The left edge's handle
 * @csspart right - The right edge's handle
 * @csspart selection - The area that's cropped to, which is dragged to move it
 * @csspart top - The top edge's handle
 * @csspart top-left - The top left corner's handle
 * @csspart top-right - The top right corner's handle
 *
 * @cssstate disabled - While it's disabled.
 * @cssstate dragging - While the user drags the area or one of its handles.
 *
 * @fires {Event} change - When the user has moved or resized the area: each step with the keyboard, and at the end of a drag. Setting `crop` doesn't dispatch it.
 * @fires {Event} error - When the image fails to load, as a native `<img>`'s "error". Like the native event, it doesn't bubble.
 * @fires {Event} input - As the user moves or resizes the area. Setting `crop` doesn't dispatch it.
 * @fires {Event} load - When the image has loaded and the area is on it, as a native `<img>`'s "load". Like the native event, it doesn't bubble.
 *
 * @prop {DOMRectReadOnly} crop - The area, in the image's own pixels. Set it to a `DOMRectInit` to move it from code; it's kept inside the image and to `aspect-ratio`.
 *
 * @readonly
 * @prop {number} naturalHeight - The image's own height in pixels, as a native `<img>`'s, or 0 until it loads.
 *
 * @readonly
 * @prop {number} naturalWidth - The image's own width in pixels, as a native `<img>`'s, or 0 until it loads.
 *
 * @method toCanvas - Draws what's in the area onto a new `<canvas>` the area's size, in the image's own pixels. Call the canvas's `toBlob()` or `toDataURL()` for a file to upload or show. Throws an "InvalidStateError" `DOMException` until the image loads.
 * @returns HTMLCanvasElement
 */
export default class ImageCrop extends LitElement {
  // So `focus()`, and a click on a `<label>` for it, focus the area's input.
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  /**
   * The image's alternative text, as a native `<img>`'s `alt`.
   */
  @property({ reflect: true })
  alt?: string;

  /**
   * Keeps the area to a width over a height, such as "1" or "16 / 9", as CSS's
   * `aspect-ratio` does. The property is that ratio as a number, or
   * `undefined` when the area takes any shape.
   */
  @property({
    attribute: 'aspect-ratio',
    converter: {
      fromAttribute: (value: string | null) => {
        // A removed attribute is `null`, which is no ratio, like any other
        // that isn't a number.
        const [width, height = 1] = (value ?? '').split('/').map(Number);
        const ratio = Number(width) / height;

        // Like CSS, a ratio that isn't a positive number is no ratio at all.
        return Number.isFinite(ratio) && ratio > 0 ? ratio : undefined;
      },
    },
  })
  aspectRatio?: number;

  /**
   * Names the bottom edge's input. "Bottom edge" in English when unset.
   */
  @property({ attribute: 'bottom-label', reflect: true })
  bottomLabel?: string;

  /**
   * Names the area's input. "Crop area" in English when unset.
   */
  @property({ attribute: 'crop-label', reflect: true })
  cropLabel?: string;

  /**
   * Fetches the image with CORS, as a native `<img>`'s `crossorigin` does, so
   * `toCanvas()` can draw one from another origin without tainting the canvas.
   */
  @property({ reflect: true })
  crossorigin?: 'anonymous' | 'use-credentials';

  @property({ reflect: true, type: Boolean })
  disabled = false;

  /**
   * Names the left edge's input. "Left edge" in English when unset.
   */
  @property({ attribute: 'left-label', reflect: true })
  leftLabel?: string;

  /**
   * Names the right edge's input. "Right edge" in English when unset.
   */
  @property({ attribute: 'right-label', reflect: true })
  rightLabel?: string;

  /**
   * The image's URL, as a native `<img>`'s `src`.
   */
  @property({ reflect: true })
  src?: string;

  /**
   * Names the top edge's input. "Top edge" in English when unset.
   */
  @property({ attribute: 'top-label', reflect: true })
  topLabel?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * The area, in the image's own pixels. Set it to a `DOMRectInit` to move it
   * from code; it's kept inside the image and to `aspect-ratio`.
   *
   * @default new DOMRectReadOnly()
   */
  @property({ attribute: false })
  get crop(): DOMRectReadOnly {
    const { height, width, x, y } = this.#isLoaded
      ? this.#rect
      : (this.#pendingRect ?? empty);

    return new DOMRectReadOnly(x, y, width, height);
  }

  set crop(crop: DOMRectInit) {
    const old = this.crop;

    const rect = {
      height: crop.height ?? 0,
      width: crop.width ?? 0,
      x: crop.x ?? 0,
      y: crop.y ?? 0,
    };

    if (this.#isLoaded) {
      this.#rect = this.#fitted(rect);
    } else {
      this.#pendingRect = rect;
    }

    this.requestUpdate('crop', old);
  }

  /**
   * The image's own height in pixels, as a native `<img>`'s, or 0 until it
   * loads.
   */
  get naturalHeight(): number {
    return this.#natural.height;
  }

  /**
   * The image's own width in pixels, as a native `<img>`'s, or 0 until it
   * loads.
   */
  get naturalWidth(): number {
    return this.#natural.width;
  }

  override render() {
    const { height, width, x, y } = this.#rect;
    const natural = this.#natural;
    const right = x + width;
    const bottom = y + height;
    const minimum = this.#minimum;
    const strings = this.#strings.value;

    // Percentages of the image's own size, so the area stays put however big
    // the image is shown. The image isn't mirrored right-to-left, so neither
    // is the area: these are physical sides.
    const percent = (value: number, total: number) =>
      `${String((value / total) * 100)}%`;

    const edges = [
      {
        handle: 'n' as const,
        label: this.topLabel ?? strings.imageCropTop,
        max: bottom - minimum,
        min: 0,
        part: 'top',
        value: y,
      },
      {
        handle: 'e' as const,
        label: this.rightLabel ?? strings.imageCropRight,
        max: natural.width,
        min: x + minimum,
        part: 'right',
        value: right,
      },
      {
        handle: 's' as const,
        label: this.bottomLabel ?? strings.imageCropBottom,
        max: natural.height,
        min: y + minimum,
        part: 'bottom',
        value: bottom,
      },
      {
        handle: 'w' as const,
        label: this.leftLabel ?? strings.imageCropLeft,
        max: right - minimum,
        min: 0,
        part: 'left',
        value: x,
      },
    ];

    const partOf = (part: string, handle: string) =>
      this.focusVisible === handle ? `${part} focus-visible` : part;

    return html`<div
      data-test="container"
      part="container"
      @keydown=${this.#onKeydown}
      @lostpointercapture=${this.#onLostPointerCapture}
      @pointercancel=${this.#onPointerUp}
      @pointerdown=${this.#onPointerDown}
      @pointermove=${this.#onPointerMove}
      @pointerup=${this.#onPointerUp}
      @touchstart=${this.#onTouchStart}
    >
      <!--
        Around the image and the area on it
        @part image - The image
      -->
      <img
        alt=${ifDefined(this.alt)}
        crossorigin=${ifDefined(this.crossorigin)}
        draggable="false"
        part="image"
        src=${ifDefined(this.src)}
        @error=${this.#onImageError}
        @load=${this.#onImageLoad}
      />

      ${
        this.#isLoaded
          ? html`<div
              data-handle="move"
              part=${partOf('selection', 'move')}
              style=${styleMap({
                inset: [
                  percent(y, natural.height),
                  percent(natural.width - right, natural.width),
                  percent(natural.height - bottom, natural.height),
                  percent(x, natural.width),
                ].join(' '),
              })}
            >
              <!--
              @part selection - The area that's cropped to, which is dragged to move it
              @part focus-visible - The selection or handle whose input has visible focus
            -->
              <input
                aria-label=${this.cropLabel ?? strings.imageCropArea}
                aria-valuetext=${strings.imageCropPosition(x, y, width, height)}
                data-handle="move"
                max=${natural.width - width}
                min="0"
                type="range"
                .value=${live(String(x))}
                ?disabled=${this.disabled}
                @blur=${this.#onBlur}
                @focus=${this.#onFocus}
                @input=${this.#onRangeInput}
              />

              ${edges.map(
                (edge) =>
                  html`<div
                    data-handle=${edge.handle}
                    part=${partOf(`handle ${edge.part}`, edge.handle)}
                  >
                    <!--
                    @part handle - Each edge's and corner's handle, which is dragged to resize the area
                    @part top - The top edge's handle
                    @part right - The right edge's handle
                    @part bottom - The bottom edge's handle
                    @part left - The left edge's handle
                  -->
                    <input
                      aria-label=${edge.label}
                      data-handle=${edge.handle}
                      max=${edge.max}
                      min=${edge.min}
                      type="range"
                      .value=${live(String(edge.value))}
                      ?disabled=${this.disabled}
                      @blur=${this.#onBlur}
                      @focus=${this.#onFocus}
                      @input=${this.#onRangeInput}
                    />
                  </div>`,
              )}
              ${corners.map(
                (corner) =>
                  html`<div
                    data-handle=${corner.handle}
                    part="handle ${corner.part}"
                  >
                    <!--
                    @part top-left - The top left corner's handle
                    @part top-right - The top right corner's handle
                    @part bottom-right - The bottom right corner's handle
                    @part bottom-left - The bottom left corner's handle
                  -->
                  </div>`,
              )}
            </div>`
          : nothing
      }
    </div>`;
  }

  /**
   * Draws what's in the area onto a new `<canvas>` the area's size, in the
   * image's own pixels. Call the canvas's `toBlob()` or `toDataURL()` for a
   * file to upload or show. Throws an "InvalidStateError" `DOMException`
   * until the image loads.
   */
  toCanvas(): HTMLCanvasElement {
    const image = this.#image;

    if (!image) {
      throw new DOMException(
        "The image hasn't loaded, so there's nothing to crop.",
        'InvalidStateError',
      );
    }

    const { height, width, x, y } = this.#rect;
    const canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    // The whole image, at its own size, shifted so the area lands on the
    // canvas, rather than only the area through `drawImage()`'s source
    // rectangle. Safari on iOS misplaces that rectangle for an SVG image, and
    // draws the wrong part of it, or nothing. The canvas clips the rest.
    //
    // A 2D context is only ever missing for a canvas that already has another
    // kind, which a new one can't.
    /* v8 ignore next */
    canvas
      .getContext('2d')
      ?.drawImage(image, -x, -y, this.#natural.width, this.#natural.height);

    return canvas;
  }

  override updated(changes: PropertyValues<this>) {
    if (changes.has('disabled')) {
      this.#setState('disabled', this.disabled);
    }
  }

  override willUpdate(changes: PropertyValues<this>) {
    // A new ratio puts the area back where it starts, rather than squeezing
    // the one there into it, which would shrink it a little each time.
    if (changes.has('aspectRatio') && this.#isLoaded) {
      this.#rect = this.#starting();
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

  // Which handle's input has visible focus, if any. The handles aren't
  // focused themselves, so they can't match `:focus-visible`.
  @state()
  private focusVisible?: string;

  // What's being dragged, the area or a handle, by which pointer, and where
  // it and the pointer were when the drag started.
  #drag?: {
    handle: Handle | 'move';
    image: HTMLImageElement;
    pointer: { x: number; y: number };
    pointerId: number;
    rect: Rect;
  };

  // The image, once it has loaded.
  #image?: HTMLImageElement;

  #internals: ElementInternals;

  #natural = { height: 0, width: 0 };

  // Set before the image loads, to start the area there rather than where it
  // would start.
  #pendingRect?: Rect;

  #rect: Rect = empty;

  #strings = new StringsController(this, imageCropStrings);

  get #isLoaded() {
    return this.#image !== undefined;
  }

  get #minimum() {
    return Math.min(minimumSize, this.#natural.width, this.#natural.height);
  }

  #onBlur = () => {
    this.focusVisible = undefined;
  };

  #onFocus = (event: FocusEvent) => {
    const input = event.target as HTMLInputElement;

    this.focusVisible = input.matches(':focus-visible')
      ? input.dataset.handle
      : undefined;
  };

  #onImageError = () => {
    this.#image = undefined;
    this.#natural = { height: 0, width: 0 };
    this.requestUpdate();
    this.dispatchEvent(new Event('error'));
  };

  #onImageLoad = (event: Event) => {
    const image = event.target as HTMLImageElement;

    this.#image = image;
    this.#natural = { height: image.naturalHeight, width: image.naturalWidth };

    this.#rect = this.#pendingRect
      ? this.#fitted(this.#pendingRect)
      : this.#starting();

    this.#pendingRect = undefined;
    this.requestUpdate();

    void this.updateComplete.then(() => {
      this.dispatchEvent(new Event('load'));
    });
  };

  #onKeydown = (event: KeyboardEvent) => {
    // Only the inputs can be focused, and each says which handle it's for.
    // While it's disabled, so are they.
    const input = event.target as HTMLElement;
    const handle = input.dataset.handle as Handle | 'move';

    const { height, width, x, y } = this.#rect;
    const natural = this.#natural;
    const stepX = Math.max(1, Math.round(natural.width / 100));
    const stepY = Math.max(1, Math.round(natural.height / 100));

    let rect: Rect | undefined;

    if (handle === 'move') {
      const moves: Partial<Record<string, Partial<Rect>>> = {
        ArrowDown: { y: y + stepY },
        ArrowLeft: { x: x - stepX },
        ArrowRight: { x: x + stepX },
        ArrowUp: { y: y - stepY },
        End: { x: natural.width },
        Home: { x: 0 },
        PageDown: { y: y + stepY * 10 },
        PageUp: { y: y - stepY * 10 },
      };

      const move = moves[event.key];
      rect = move && this.#fitted({ ...this.#rect, ...move });
    } else if (handle === 'n' || handle === 's') {
      // The edge moves the way the key points: up is up.
      const edge = handle === 'n' ? y : y + height;

      const positions: Partial<Record<string, number>> = {
        ArrowDown: edge + stepY,
        ArrowUp: edge - stepY,
        End: natural.height,
        Home: 0,
        PageDown: edge + stepY * 10,
        PageUp: edge - stepY * 10,
      };

      const position = positions[event.key];

      rect =
        position === undefined
          ? undefined
          : this.#resized(handle, 0, position, this.#rect);
    } else {
      // Like a native range input, up and Page Up are toward the higher value,
      // which is rightward.
      const edge = handle === 'w' ? x : x + width;

      const positions: Partial<Record<string, number>> = {
        ArrowDown: edge - stepX,
        ArrowLeft: edge - stepX,
        ArrowRight: edge + stepX,
        ArrowUp: edge + stepX,
        End: natural.width,
        Home: 0,
        PageDown: edge - stepX * 10,
        PageUp: edge + stepX * 10,
      };

      const position = positions[event.key];

      rect =
        position === undefined
          ? undefined
          : this.#resized(handle, position, 0, this.#rect);
    }

    if (!rect) {
      return;
    }

    event.preventDefault(); // Prevent page scroll
    this.#change(rect, true);
  };

  // After "pointerup" and "pointercancel" both, so a drag the browser takes
  // over, such as to scroll, still ends. "pointerup" and "pointercancel" end
  // it too, in case the capture is lost without a word, so a drag never
  // outlives its pointer.
  #onLostPointerCapture = () => {
    this.#endDrag();
  };

  #onPointerDown = (event: PointerEvent) => {
    const container = event.currentTarget as HTMLElement;

    const target = (event.target as Element).closest<HTMLElement>(
      '[data-handle]',
    );

    const image = this.#image;

    // One drag at a time, so a second finger doesn't take over the first's.
    if (
      this.disabled ||
      event.button !== 0 ||
      isDragging(container, this.#drag?.pointerId) ||
      !target ||
      !image
    ) {
      return;
    }

    // So the drag doesn't select text on its way.
    event.preventDefault();

    const handle = target.dataset.handle as Handle | 'move';

    this.#drag = {
      handle,
      image,
      pointer: this.#pointAt(event, image),
      pointerId: event.pointerId,
      rect: this.#rect,
    };

    this.#setState('dragging', true);
    container.setPointerCapture(event.pointerId);

    // A touch has no keyboard to pick up where it leaves off, and Safari on
    // iOS scrolls a focused input into view a moment later, despite
    // `preventScroll`, which would move the image out from under the finger
    // mid-drag.
    if (event.pointerType === 'touch') {
      return;
    }

    // Canceling "pointerdown" keeps focus where it was, so it's moved here
    // instead, so the keyboard picks up where the pointer leaves off. A corner
    // has no input of its own, so it's the area's. Without scrolling, since
    // what's focused is already where the pointer is.
    const input = target.querySelector<HTMLInputElement>(':scope > input');

    if (input) {
      input.focus({ preventScroll: true });
    } else {
      this.focus({ preventScroll: true });
    }
  };

  // Only the pointer that started the drag moves it.
  #onPointerMove = (event: PointerEvent) => {
    const drag = this.#drag;

    if (event.pointerId !== drag?.pointerId) {
      return;
    }

    const point = this.#pointAt(event, drag.image);

    const rect =
      drag.handle === 'move'
        ? this.#fitted({
            ...drag.rect,
            x: drag.rect.x + point.x - drag.pointer.x,
            y: drag.rect.y + point.y - drag.pointer.y,
          })
        : this.#resized(drag.handle, point.x, point.y, drag.rect);

    this.#change(rect, false);
  };

  #onPointerUp = (event: PointerEvent) => {
    if (event.pointerId === this.#drag?.pointerId) {
      this.#endDrag();
    }
  };

  // Only from a screenreader, such as one on a phone after a swipe up or
  // down: the arrow keys are handled above, and the inputs are hidden from the
  // pointer. Each is a step taken and let go of, like a key, so it reports
  // "change" as well.
  #onRangeInput = (event: Event) => {
    const input = event.target as HTMLInputElement;
    const handle = input.dataset.handle as Handle | 'move';
    const value = Number(input.value);

    // "input" composes, so it would escape alongside the host's own.
    event.stopPropagation();

    const rect =
      handle === 'move'
        ? this.#fitted({ ...this.#rect, x: value })
        : this.#resized(handle, value, value, this.#rect);

    this.#change(rect, true);

    // Rendered again even when nothing changed, so the input goes back to the
    // value it's kept to.
    this.requestUpdate();
  };

  // Safari on iOS can still scroll the page while the area is dragged,
  // despite `touch-action: none`. A touch whose "touchstart" is canceled
  // never scrolls, and canceling it leaves pointer events alone, so the drag
  // still works.
  #onTouchStart = (event: TouchEvent) => {
    if (!this.disabled && (event.target as Element).closest('[data-handle]')) {
      event.preventDefault();
    }
  };

  // Moves the area, and reports "input" if that changed it, and "change" as
  // well when `isCommitted`.
  #change(rect: Rect, isCommitted: boolean) {
    if (isSame(rect, this.#rect)) {
      return;
    }

    const old = this.crop;

    this.#rect = rect;
    this.requestUpdate('crop', old);
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));

    if (isCommitted) {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  }

  // The rect, kept inside the image, at least as big as the minimum, and as
  // Ends a drag, if there's one, and reports "change" if it changed the area.
  #endDrag() {
    const drag = this.#drag;

    this.#drag = undefined;
    this.#setState('dragging', false);

    if (drag && !isSame(drag.rect, this.#rect)) {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  }

  // big as it can be at the aspect ratio inside where it was put.
  #fitted(rect: Rect): Rect {
    const natural = this.#natural;
    const minimum = this.#minimum;
    const ratio = this.aspectRatio;

    let width = clamp(Math.round(rect.width), minimum, natural.width);
    let height = clamp(Math.round(rect.height), minimum, natural.height);

    if (ratio !== undefined) {
      const fittedWidth = Math.min(width, height * ratio);

      width = Math.max(Math.round(fittedWidth), minimum);
      height = Math.max(Math.round(width / ratio), minimum);

      // A ratio that can't be met at the minimum is met as closely as the
      // image allows.
      width = Math.min(width, natural.width);
      height = Math.min(height, natural.height);
    }

    return {
      height,
      width,
      x: clamp(Math.round(rect.x), 0, natural.width - width),
      y: clamp(Math.round(rect.y), 0, natural.height - height),
    };
  }

  // Where the pointer is, in the image's own pixels.
  #pointAt(event: PointerEvent, image: HTMLImageElement) {
    const box = image.getBoundingClientRect();

    return {
      x:
        ((event.clientX - box.left) / Math.max(box.width, 1)) *
        this.#natural.width,
      y:
        ((event.clientY - box.top) / Math.max(box.height, 1)) *
        this.#natural.height,
    };
  }

  // The rect with a handle's edges moved to a point, in the image's own
  // pixels. The opposite edges stay put. At an aspect ratio, a corner follows
  // whichever way the pointer has gone further, and an edge keeps the area
  // centered the other way.
  #resized(handle: Handle, pointX: number, pointY: number, rect: Rect): Rect {
    const natural = this.#natural;
    const minimum = this.#minimum;
    const ratio = this.aspectRatio;
    const isHorizontal = handle.includes('e') || handle.includes('w');
    const isVertical = handle.includes('n') || handle.includes('s');

    let left = rect.x;
    let top = rect.y;
    let right = rect.x + rect.width;
    let bottom = rect.y + rect.height;

    if (handle.includes('w')) {
      left = clamp(pointX, 0, right - minimum);
    }

    if (handle.includes('e')) {
      right = clamp(pointX, left + minimum, natural.width);
    }

    if (handle.includes('n')) {
      top = clamp(pointY, 0, bottom - minimum);
    }

    if (handle.includes('s')) {
      bottom = clamp(pointY, top + minimum, natural.height);
    }

    if (ratio === undefined) {
      return this.#fitted({
        height: bottom - top,
        width: right - left,
        x: left,
        y: top,
      });
    }

    const centerX = rect.x + rect.width / 2;
    const centerY = rect.y + rect.height / 2;

    // How big the area can get with its fixed edges where they are. An edge
    // keeps the area centered the other way, as far as the image allows, and
    // moves it along when it would go past the image's edge.
    const availableWidth = handle.includes('w')
      ? rect.x + rect.width
      : handle.includes('e')
        ? natural.width - rect.x
        : natural.width;

    const availableHeight = handle.includes('n')
      ? rect.y + rect.height
      : handle.includes('s')
        ? natural.height - rect.y
        : natural.height;

    const width = right - left;
    const height = bottom - top;

    const wanted = isVertical
      ? isHorizontal
        ? Math.max(width, height * ratio)
        : height * ratio
      : width;

    const fittedWidth = Math.round(
      Math.min(
        Math.max(wanted, minimum * Math.max(1, ratio)),
        availableWidth,
        availableHeight * ratio,
      ),
    );

    const fittedHeight = Math.round(fittedWidth / ratio);

    return {
      height: fittedHeight,
      width: fittedWidth,
      x: handle.includes('w')
        ? rect.x + rect.width - fittedWidth
        : handle.includes('e')
          ? rect.x
          : clamp(
              Math.round(centerX - fittedWidth / 2),
              0,
              natural.width - fittedWidth,
            ),
      y: handle.includes('n')
        ? rect.y + rect.height - fittedHeight
        : handle.includes('s')
          ? rect.y
          : clamp(
              Math.round(centerY - fittedHeight / 2),
              0,
              natural.height - fittedHeight,
            ),
    };
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // Where the area starts: centered, covering most of the image, at the
  // aspect ratio.
  #starting(): Rect {
    const natural = this.#natural;
    const ratio = this.aspectRatio ?? natural.width / natural.height;

    const width =
      Math.min(natural.width, natural.height * ratio) * startingCoverage;

    const height = width / ratio;

    return this.#fitted({
      height,
      width,
      x: (natural.width - width) / 2,
      y: (natural.height - height) / 2,
    });
  }
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

function isSame(a: Rect, b: Rect) {
  return (
    a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
  );
}
