import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type TemplateResult,
} from 'lit';
import { property } from 'lit/decorators.js';
import Dialog from './dialog.class.js';
import StringsController, { floatingPanelStrings } from './library/strings.js';
import styles from './floating-panel.styles.js';

// How far, in pixels, an arrow key moves or resizes it, and with Shift.
const keyStep = 10;
const largeKeyStep = 50;

// What a press on the label is for instead of moving it, such as a button or
// a link slotted into it.
const interactive =
  "a[href], button, input, select, textarea, [contenteditable]:not([contenteditable='false'])";

interface Drag {
  kind: 'move' | 'resize';
  pointerId: number;
  rect: DOMRect;
  x: number;
  y: number;
}

/**
 * A dialog with no visual styles that floats over the page as a window does:
 * it's moved by its label or its move handle, and resized by its resize
 * handle, with a pointer or the arrow keys. It's Dialog, so setting `open` or
 * calling `show()` opens it non-modally, and the page behind it stays
 * interactive.
 *
 * Everything else is Dialog's: `open`, `returnValue`, `close(returnValue)`, a
 * slotted `<form method="dialog">`, the label, focus moving into it when it
 * opens and back when it closes, and "cancel" and "close" from the host. As
 * Drawer's does, `closedby` defaults to "closerequest", so Escape closes it
 * where the browser supports `closedby`, as Safari does from 27.3.
 *
 * Until it's moved, it's wherever its styles put it, and its size is theirs
 * until it's resized. Once it is, `x` and `y` are where its top left corner
 * is, and `width` and `height` its size, all in pixels from the viewport's top
 * left. Set them to put it somewhere, or to restore where someone left it.
 * They're set on the `<dialog>` as important inline styles, so they win over
 * the page's styles for `::part(dialog)`, and `min-width`, `max-width`, `min-height` and
 * `max-height` there still bound a resize. It's kept inside the viewport,
 * as it's moved and resized, and when the viewport shrinks.
 *
 * A press on the label moves it, unless it's on something in the label, such
 * as a button. The move handle moves it too, and is how a keyboard does: the
 * arrow keys move it 10 pixels, or 50 with Shift. The resize handle resizes it
 * from its bottom corner on the inline end, the bottom right but in a
 * right-to-left page, by a pointer or by the arrow keys. Both handles are
 * buttons, with text an icon can replace. "positionchange" and "sizechange"
 * are dispatched when someone finishes moving or resizing it.
 *
 * Where the handles go, and how it all looks, is up to its parts.
 *
 * @attr {'any'|'closerequest'|'none'} [closedby] - Passed to the `<dialog>`. "any" closes it on a click outside it where the browser supports that. Browsers that don't ignore it.
 * @attr {number} [height] - Its height in pixels, once it's been resized or when set. Until then, its styles size it. Like a native input's `value`, the attribute is where it starts and the property is the current one.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [instructions-label] - Describes the move and resize handles to screenreaders. "Press the arrow keys…" in English when unset.
 * @attr {string} [label] - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {boolean} [modal=false] - Opens it as a modal when `open` is set, as `showModal()` does, for a modal opened declaratively. Not on a native `<dialog>`, where `open` always opens a non-modal one. `show()` and `showModal()` open it as they say whatever it is, and a change while it's open waits for it to open again.
 * @attr {string} [move-label] - The move handle's text and so its accessible name, which it stays when an icon is slotted into `move-icon`. "Move" in English when unset.
 * @attr {boolean} [open=false] - Whether it's open. Setting it opens it non-modally, as `open` does on a `<dialog>`, unless `modal` is set.
 * @attr {string} [resize-label] - The resize handle's text and so its accessible name, which it stays when an icon is slotted into `resize-icon`. "Resize" in English when unset.
 * @attr {number} [width] - Its width in pixels, once it's been resized or when set. Until then, its styles size it. Like a native input's `value`, the attribute is where it starts and the property is the current one.
 * @attr {number} [x] - How far its left edge is from the viewport's, in pixels, once it's been moved or when set. Until then, its styles place it. Like a native input's `value`, the attribute is where it starts and the property is the current one.
 * @attr {number} [y] - How far its top edge is from the viewport's, in pixels, once it's been moved or when set. Until then, its styles place it. Like a native input's `value`, the attribute is where it starts and the property is the current one.
 *
 * @slot {Element | string}
 * @slot {Element | string} [label] - Its heading, in place of `label`
 * @slot {Element} [move-icon] - An icon to show in the move handle in place of its text, such as a grip. The handle is still named by its move-label.
 * @slot {Element} [resize-icon] - An icon to show in the resize handle in place of its text, such as diagonal lines. The handle is still named by its resize-label.
 *
 * @csspart dialog - The native dialog. A modal one's backdrop is its ::backdrop
 * @csspart label - The label
 * @csspart move-handle - The button that moves it, by a pointer or the arrow keys
 * @csspart resize-handle - The button that resizes it from its bottom corner on the inline end, by a pointer or the arrow keys
 *
 * @cssstate moving - While a pointer moves it, until it's let go of.
 * @cssstate open - While it's open.
 * @cssstate resizing - While a pointer resizes it, until it's let go of.
 *
 * @fires {Event} cancel - When something asks it to close: Escape, a click outside with `closedby="any"`, or `requestClose()`. Cancel it to keep it open, as a native dialog's.
 * @fires {Event} close - When it closes, as a native dialog's does.
 * @fires {Event} positionchange - When the user finishes moving it: when a pointer that moved it is let go of, and on each arrow key on the move handle. Setting `x` or `y` doesn't dispatch it.
 * @fires {Event} sizechange - When the user finishes resizing it: when a pointer that resized it is let go of, and on each arrow key on the resize handle. Setting `width` or `height` doesn't dispatch it.
 * @fires {ToggleEvent} toggle - When it opens or closes, as a `ToggleEvent` with `oldState` and `newState` that doesn't bubble, as a popover's does.
 *
 * @prop {string} returnValue - The `<dialog>`'s, so `close(returnValue)` and a `<form method="dialog">` set it the way they do natively.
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
export default class FloatingPanel extends Dialog {
  /**
   * Its height in pixels, once it's been resized or when set. Until then, its
   * styles size it. Like a native input's `value`, the attribute is where it
   * starts and the property is the current one.
   */
  @property({ type: Number })
  height?: number;

  /**
   * Describes the move and resize handles to screenreaders. "Press the arrow
   * keys…" in English when unset.
   */
  @property({ attribute: 'instructions-label', reflect: true })
  instructionsLabel?: string;

  /**
   * The move handle's text and so its accessible name, which it stays when an
   * icon is slotted into `move-icon`. "Move" in English when unset.
   */
  @property({ attribute: 'move-label', reflect: true })
  moveLabel?: string;

  /**
   * The resize handle's text and so its accessible name, which it stays when
   * an icon is slotted into `resize-icon`. "Resize" in English when unset.
   */
  @property({ attribute: 'resize-label', reflect: true })
  resizeLabel?: string;

  /**
   * Its width in pixels, once it's been resized or when set. Until then, its
   * styles size it. Like a native input's `value`, the attribute is where it
   * starts and the property is the current one.
   */
  @property({ type: Number })
  width?: number;

  /**
   * How far its left edge is from the viewport's, in pixels, once it's been
   * moved or when set. Until then, its styles place it. Like a native input's
   * `value`, the attribute is where it starts and the property is the current
   * one.
   */
  @property({ type: Number })
  x?: number;

  /**
   * How far its top edge is from the viewport's, in pixels, once it's been
   * moved or when set. Until then, its styles place it. Like a native input's
   * `value`, the attribute is where it starts and the property is the current
   * one.
   */
  @property({ type: Number })
  y?: number;

  override connectedCallback() {
    super.connectedCallback();
    window.addEventListener('resize', this.#onWindowResize);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener('resize', this.#onWindowResize);
    this.#endDrag();
  }

  override firstUpdated() {
    super.firstUpdated();

    // On the `<dialog>`, which takes the pointer's capture once a press
    // starts, so it gets every move after that.
    const dialog = this.#dialog;

    /* v8 ignore next 3 */
    if (!dialog) {
      return;
    }

    dialog.addEventListener('lostpointercapture', this.#onLostPointerCapture);
    dialog.addEventListener('pointerdown', this.#onPointerDown);
    dialog.addEventListener('pointermove', this.#onPointerMove);
    dialog.addEventListener('pointerup', this.#onPointerUp);
  }

  /** @internal For Slab's own subclasses. Not public API. */
  protected override renderContent(): TemplateResult {
    // On the buttons as well as in them, so they're still the buttons' names
    // when icons are slotted in place of the text.
    const moveLabel = this.moveLabel ?? this.#strings.value.floatingPanelMove;

    const resizeLabel =
      this.resizeLabel ?? this.#strings.value.floatingPanelResize;

    return html`<button
        aria-describedby="instructions"
        aria-label=${moveLabel}
        data-handle="move"
        part="move-handle"
        type="button"
        @keydown=${this.#onMoveKeydown}
      >
        <!-- The button that moves it, by a pointer or the arrow keys -->
        <slot name="move-icon">
          <!--
            An icon to show in the move handle in place of its text, such as a grip. The handle is still named by its move-label.
            @type {Element}
          -->
          ${moveLabel}
        </slot>
      </button>

      <slot>
        <!-- @type {Element | string} -->
      </slot>

      <button
        aria-describedby="instructions"
        aria-label=${resizeLabel}
        data-handle="resize"
        part="resize-handle"
        type="button"
        @keydown=${this.#onResizeKeydown}
      >
        <!-- The button that resizes it from its bottom corner on the inline end, by a pointer or the arrow keys -->
        <slot name="resize-icon">
          <!--
            An icon to show in the resize handle in place of its text, such as diagonal lines. The handle is still named by its resize-label.
            @type {Element}
          -->
          ${resizeLabel}
        </slot>
      </button>

      <span hidden id="instructions"
        >${
          this.instructionsLabel ??
          this.#strings.value.floatingPanelInstructions
        }</span
      >`;
  }

  override updated() {
    super.updated();

    const dialog = this.#dialog;

    /* v8 ignore next 3 */
    if (!dialog) {
      return;
    }

    // Inline and important, so they win over the page's styles for
    // `::part(dialog)`, which win over a shadow root's inline styles that
    // aren't important. Physical rather than logical, as a pointer's
    // coordinates are. A margin would move it from where it's put, so it's
    // taken away on each side it's put from.
    const { style } = dialog;

    for (const [value, start, end, margin] of [
      [this.x, 'left', 'right', 'margin-inline'],
      [this.y, 'top', 'bottom', 'margin-block'],
    ] as const) {
      if (value === undefined || Number.isNaN(value)) {
        style.removeProperty(start);
        style.removeProperty(end);
        style.removeProperty(margin);
      } else {
        style.setProperty(start, `${value}px`, 'important');
        style.setProperty(end, 'auto', 'important');
        style.setProperty(margin, '0', 'important');
      }
    }

    for (const [value, name] of [
      [this.width, 'width'],
      [this.height, 'height'],
    ] as const) {
      if (value === undefined || Number.isNaN(value)) {
        style.removeProperty(name);
      } else {
        style.setProperty(name, `${value}px`, 'important');
      }
    }

    if (!this.open) {
      this.#endDrag();
    }
  }

  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }

  // The handles, around what's slotted: the move handle first, so it's the
  // first thing in the panel Tab reaches, near its label, and the resize
  // handle last, at the end, where it resizes from.

  constructor() {
    super();

    // In the constructor rather than as a field, so it's set through Dialog's
    // reactive property instead of shadowing it.
    this.closedby = 'closerequest';
  }

  #drag?: Drag;

  #internals = this.internals;

  // Whether the pointer has moved or resized it since it was pressed, so
  // letting go dispatches an event only when something changed.
  #isChanged = false;

  #strings = new StringsController(this, floatingPanelStrings);

  get #dialog(): HTMLDialogElement | null {
    return this.renderRoot.querySelector('dialog');
  }

  get #isRtl(): boolean {
    return this.matches(':dir(rtl)');
  }

  // The viewport, less its scrollbars, which a fixed element can't go under.
  get #viewport(): { height: number; width: number } {
    const { clientHeight, clientWidth } = document.documentElement;

    return { height: clientHeight, width: clientWidth };
  }

  #onLostPointerCapture = (event: PointerEvent) => {
    if (event.pointerId === this.#drag?.pointerId) {
      this.#finishDrag();
    }
  };

  #onMoveKeydown = (event: KeyboardEvent) => {
    const delta = this.#keyDelta(event);
    const rect = this.#dialog?.getBoundingClientRect();

    /* v8 ignore next 3 */
    if (!delta || !rect) {
      return;
    }

    event.preventDefault();
    this.#moveTo(rect, rect.left + delta.x, rect.top + delta.y);
    this.#dispatch('move');
  };

  #onPointerDown = (event: PointerEvent) => {
    const kind = this.#kindOf(event);
    const dialog = this.#dialog;

    if (!kind || !dialog || event.button !== 0 || this.#drag) {
      return;
    }

    // Kept from selecting text as it's dragged, and from scrolling the page
    // on a touchscreen, by the styles of `:state(moving)` and
    // `:state(resizing)` and the handles' own.
    dialog.setPointerCapture(event.pointerId);

    this.#isChanged = false;

    this.#drag = {
      kind,
      pointerId: event.pointerId,
      rect: dialog.getBoundingClientRect(),
      x: event.clientX,
      y: event.clientY,
    };

    this.#internals.states.add(kind === 'move' ? 'moving' : 'resizing');
  };

  #onPointerMove = (event: PointerEvent) => {
    const drag = this.#drag;

    if (drag?.pointerId !== event.pointerId) {
      return;
    }

    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;

    if (drag.kind === 'move') {
      this.#moveTo(drag.rect, drag.rect.left + x, drag.rect.top + y);
    } else {
      this.#resizeBy(drag.rect, x, y);
    }

    this.#isChanged = true;
  };

  #onPointerUp = (event: PointerEvent) => {
    if (event.pointerId === this.#drag?.pointerId) {
      this.#finishDrag();
    }
  };

  #onResizeKeydown = (event: KeyboardEvent) => {
    const delta = this.#keyDelta(event);
    const rect = this.#dialog?.getBoundingClientRect();

    /* v8 ignore next 3 */
    if (!delta || !rect) {
      return;
    }

    event.preventDefault();
    this.#resizeBy(rect, delta.x, delta.y);
    this.#dispatch('resize');
  };

  // A smaller viewport could leave it partly outside, where it can't be
  // reached to move it back, so it's moved in. One that's never been moved is
  // where its styles put it, which is up to them.
  #onWindowResize = () => {
    const rect = this.#dialog?.getBoundingClientRect();

    if (!this.open || !rect || (this.x === undefined && this.y === undefined)) {
      return;
    }

    this.#moveTo(rect, rect.left, rect.top);
  };

  // Each written out, so the analyzer finds them.
  #dispatch(kind: Drag['kind']) {
    if (kind === 'move') {
      this.dispatchEvent(
        new Event('positionchange', { bubbles: true, composed: true }),
      );
    } else {
      this.dispatchEvent(
        new Event('sizechange', { bubbles: true, composed: true }),
      );
    }
  }

  #endDrag() {
    const drag = this.#drag;

    if (!drag) {
      return;
    }

    this.#drag = undefined;
    this.#internals.states.delete('moving');
    this.#internals.states.delete('resizing');

    if (this.#dialog?.hasPointerCapture(drag.pointerId)) {
      this.#dialog.releasePointerCapture(drag.pointerId);
    }
  }

  #finishDrag() {
    const kind = this.#drag?.kind;

    this.#endDrag();

    if (kind && this.#isChanged) {
      this.#isChanged = false;
      this.#dispatch(kind);
    }
  }

  // The arrow key's direction, in pixels, or nothing for another key.
  #keyDelta(event: KeyboardEvent): { x: number; y: number } | undefined {
    const distance = event.shiftKey ? largeKeyStep : keyStep;

    const directions: Record<string, { x: number; y: number }> = {
      ArrowDown: { x: 0, y: distance },
      ArrowLeft: { x: -distance, y: 0 },
      ArrowRight: { x: distance, y: 0 },
      ArrowUp: { x: 0, y: -distance },
    };

    return event.altKey || event.ctrlKey || event.metaKey
      ? undefined
      : directions[event.key];
  }

  // What a press is for: the move handle and the label move it, unless it's
  // on something in the label, such as a button, and the resize handle
  // resizes it.
  #kindOf(event: PointerEvent): Drag['kind'] | undefined {
    // Only what's in the `<dialog>`, whose listener this is, so a press on
    // what's slotted, outside the label, moves nothing.
    const { currentTarget } = event;
    const path = event.composedPath();
    const end = path.findIndex((target) => target === currentTarget);
    const inside = path.slice(0, end);

    for (const target of inside) {
      // An icon slotted into a handle is an SVG element.
      if (!(target instanceof HTMLElement)) {
        continue;
      }

      if (target.dataset.handle === 'move') {
        return 'move';
      }

      if (target.dataset.handle === 'resize') {
        return 'resize';
      }

      if (target.matches(interactive)) {
        return;
      }

      if (target.part.contains('label')) {
        return 'move';
      }
    }

    return;
  }

  // Its top left corner to here, but no further than keeps it inside the
  // viewport. One bigger than the viewport keeps its top left corner inside.
  #moveTo(rect: DOMRect, x: number, y: number) {
    const viewport = this.#viewport;

    this.x = Math.round(Math.max(0, Math.min(x, viewport.width - rect.width)));

    this.y = Math.round(
      Math.max(0, Math.min(y, viewport.height - rect.height)),
    );
  }

  // Resized from its bottom corner on the inline end, which a pointer has
  // moved by this much from where it was in `rect`. In a right-to-left page,
  // that corner is on the left, so its left edge moves and its right edge
  // stays. It's no bigger than the viewport leaves room for, and no smaller
  // than nothing. Its styles' minimums and maximums still bound it.
  #resizeBy(rect: DOMRect, x: number, y: number) {
    const viewport = this.#viewport;
    const isRtl = this.#isRtl;

    const width = Math.round(
      Math.max(
        0,
        Math.min(
          rect.width + (isRtl ? -x : x),
          isRtl ? rect.right : viewport.width - rect.left,
        ),
      ),
    );

    this.width = width;

    this.height = Math.round(
      Math.max(0, Math.min(rect.height + y, viewport.height - rect.top)),
    );

    this.x = Math.round(isRtl ? rect.right - width : rect.left);
    this.y = Math.round(rect.top);
  }
}
