import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { styleMap } from 'lit/directives/style-map.js';
import LitElement from './library/lit-element.js';
import slab from './library/version.js';
import assertSlot from './library/assert-slot.js';
import { localeOf } from './library/format.js';
import isDragging from './library/is-dragging.js';
import StringsController, { imageCompareStrings } from './library/strings.js';
import styles from './image-compare.styles.js';

/**
 * A before and after comparison with no visual styles: two images, or
 * anything else, laid over each other, and a divider that's dragged, or moved
 * with the keyboard, to show more of one and less of the other.
 *
 * `value` is where the divider is, as a percentage from the inline start, or
 * from the top when `orientation` is "horizontal". The "before" slot shows on
 * the divider's start side and the "after" slot on its end side. Pressing
 * anywhere on it moves the divider there and drags it.
 *
 * Inside the divider is a visually hidden range input, which is what's focused
 * and what a screenreader reads, as a slider named by `label`. A range input is
 * what screenreaders on phones know how to adjust, with a swipe up or down.
 * Left and Right move the divider, or Up and Down when `orientation` is
 * "horizontal", by `step`. Home and End move it to either edge.
 *
 * Laying the two over each other and clipping the "before" slot at the divider
 * is what a comparison does, so that's functional and done here. Slotted
 * elements fill the comparison, so two images of the same size line up. Style
 * the rest through its parts and through `:state(dragging)` and
 * `:state(disabled)`. The divider is as small as what's in it until it's
 * styled, so give it a size and a color. Its `handle` part sits in its middle,
 * with a `handle` slot for an icon. Focus is on the input inside the divider,
 * so the handle has a `focus-visible` part while the input's focus is
 * visible, for a focus ring. The `container` part sets
 * `--image-compare-value` to where the divider is, such as `50%`, for styles
 * of your own that follow it.
 *
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {string} [label] - Names the divider's slider for screenreaders. Defaults to "Divider" in English.
 * @attr {'horizontal'|'vertical'} [orientation='vertical'] - The divider's. A vertical one moves side to side, between "before" on the inline start and "after" on the inline end. A horizontal one moves up and down, between "before" above and "after" below.
 * @attr {number} [step=5] - How far each arrow key moves the divider, as a percentage.
 * @attr {number} [value=50] - Where the divider is, as a percentage from the inline start, or from the top when `orientation` is "horizontal". It's always between 0 and 100.
 *
 * @slot {Element} [after] - What it looks like after, on the divider's end side. Usually an image.
 * @slot {Element} [before] - What it looks like before, on the divider's start side. Usually an image.
 * @slot {Element} [handle] - An icon for the handle, such as an SVG of two arrows
 *
 * @csspart after - Around the "after" slot
 * @csspart before - Around the "before" slot, clipped at the divider
 * @csspart container - The two slots and the divider. Pressing anywhere on it moves the divider there.
 * @csspart divider - The line between the two, which is dragged
 * @csspart focus-visible - The handle while the divider's input has visible focus
 * @csspart handle - Around the "handle" slot, in the middle of the divider
 *
 * @cssstate disabled - While it's disabled.
 * @cssstate dragging - While the user drags its divider.
 *
 * @fires {Event} change - When the user finishes moving the divider. Setting `value` doesn't dispatch it.
 * @fires {Event} input - As the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 */
export default class ImageCompare extends LitElement {
  @property({ reflect: true, type: Boolean })
  disabled = false;

  /**
   * Names the divider's slider for screenreaders. Defaults to "Divider" in
   * English.
   */
  @property({ reflect: true })
  label?: string;

  /**
   * The divider's. A vertical one moves side to side, between "before" on the
   * inline start and "after" on the inline end. A horizontal one moves up and
   * down, between "before" above and "after" below.
   */
  @property({ reflect: true, useDefault: true })
  orientation: 'horizontal' | 'vertical' = 'vertical';

  /**
   * How far each arrow key moves the divider, as a percentage.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  step = 5;

  /**
   * Where the divider is, as a percentage from the inline start, or from the
   * top when `orientation` is "horizontal". It's always between 0 and 100.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  value = 50;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override focus(options?: FocusOptions) {
    this.#inputElementRef.value?.focus(options);
  }

  override render() {
    const isVertical = this.orientation === 'vertical';
    const rounded = Math.round(this.value);

    // ARIA goes on attributes rather than on ElementInternals, so Playwright's
    // role queries and ARIA snapshots, and Axe, read it.
    //
    // The input's value is rounded because dragging lands between whole
    // percentages, and a screenreader would read out every decimal place. A
    // range input also snaps its value to its `step`, so `aria-valuetext` says
    // where the divider actually is.
    return html`<div
      part="container"
      style=${styleMap({ '--image-compare-value': `${this.value}%` })}
      @dragstart=${this.#onDragStart}
      @lostpointercapture=${this.#onLostPointerCapture}
      @pointerdown=${this.#onPointerDown}
      @pointermove=${this.#onPointerMove}
    >
      <!-- The two slots and the divider. Pressing anywhere on it moves the divider there. -->
      <div part="before">
        <!-- Around the "before" slot, clipped at the divider -->
        <slot name="before" ${assertSlot()}>
          <!--
            What it looks like before, on the divider's start side. Usually an image.
            @type {Element}
          -->
        </slot>
      </div>

      <div part="after">
        <!-- Around the "after" slot -->
        <slot name="after" ${assertSlot()}>
          <!--
            What it looks like after, on the divider's end side. Usually an image.
            @type {Element}
          -->
        </slot>
      </div>

      <div data-test="divider" part="divider" @touchstart=${this.#onTouchStart}>
        <!-- The line between the two, which is dragged -->
        <div part=${this.isFocusVisible ? 'handle focus-visible' : 'handle'}>
          <!--
            @part handle - Around the "handle" slot, in the middle of the divider
            @part focus-visible - The handle while the divider's input has visible focus
          -->
          <slot name="handle">
            <!--
              An icon for the handle, such as an SVG of two arrows
              @type {Element}
            -->
          </slot>
        </div>

        <input
          aria-label=${this.label ?? this.#strings.value.imageCompareDivider}
          aria-orientation=${isVertical ? 'horizontal' : 'vertical'}
          aria-valuetext=${new Intl.NumberFormat(localeOf(this), {
            style: 'percent',
          }).format(rounded / 100)}
          max="100"
          min="0"
          step=${this.step}
          type="range"
          .value=${live(String(rounded))}
          ?disabled=${this.disabled}
          @blur=${this.#onInputBlur}
          @focus=${this.#onInputFocus}
          @input=${this.#onInput}
          @keydown=${this.#onKeydown}
          ${ref(this.#inputElementRef)}
        />
      </div>
    </div>`;
  }

  override updated(changes: PropertyValues<this>) {
    if (changes.has('disabled')) {
      this.#setState('disabled', this.disabled);
    }
  }

  // Kept between 0 and 100 before rendering, so `value` is never outside them.
  override willUpdate() {
    this.value = this.#clamp(this.value);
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

  // Whether the divider's input has focus that's visible, for the handle's
  // `focus-visible` part. The handle isn't focused itself, so it can't match
  // `:focus-visible`.
  @state()
  private isFocusVisible = false;

  // The value a drag started from, so letting go reports "change" only when
  // the drag moved the divider.
  #drag?: { pointerId: number; value: number };

  #inputElementRef = createRef<HTMLInputElement>();

  #internals: ElementInternals;

  // Whether `#onPointerDown()` is focusing the input, so the divider doesn't
  // get a focus ring from a press.
  #isFocusingByPointer = false;

  #strings = new StringsController(this, imageCompareStrings);

  get #isRtl() {
    return getComputedStyle(this).direction === 'rtl';
  }

  // A slotted image would otherwise be dragged out of the comparison, as a
  // file, rather than moving the divider.
  #onDragStart = (event: DragEvent) => {
    event.preventDefault();
  };

  // Only from a screenreader, such as one on a phone after a swipe up or down:
  // the arrow keys are handled in "keydown", and the input is hidden from the
  // pointer. Each is a step taken and let go of, like a key, so it reports
  // "change" as well.
  #onInput = (event: Event) => {
    // "input" composes, so it would escape alongside the host's own.
    event.stopPropagation();

    const input = event.target as HTMLInputElement;

    if (this.#moveTo(Number(input.value))) {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }

    // Rendered again even when nothing moved, so the input goes back to the
    // value it's kept to.
    this.requestUpdate();
  };

  #onInputBlur = () => {
    this.isFocusVisible = false;
  };

  // Not when a press focused it. A range input matches `:focus-visible`
  // however it's focused in some browsers, but a ring on a handle that's being
  // dragged would only get in the way.
  #onInputFocus = (event: FocusEvent) => {
    this.isFocusVisible =
      !this.#isFocusingByPointer &&
      (event.target as HTMLInputElement).matches(':focus-visible');
  };

  // Never while disabled, since a disabled input gets no key events.
  #onKeydown = (event: KeyboardEvent) => {
    // Left and Right move a vertical divider that way. So in a right-to-left
    // comparison, where `value` runs from the right, Left makes it bigger.
    const inlineStep = this.#isRtl ? -this.step : this.step;

    const values: Partial<Record<string, number>> =
      this.orientation === 'vertical'
        ? {
            ArrowLeft: this.value - inlineStep,
            ArrowRight: this.value + inlineStep,
          }
        : {
            ArrowDown: this.value + this.step,
            ArrowUp: this.value - this.step,
          };

    values.End = 100;
    values.Home = 0;

    const value = values[event.key];

    if (value === undefined) {
      // The input would move itself on the other arrows and on Page Up and
      // Page Down, the wrong way for a divider that moves along the other axis.
      if (
        [
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'ArrowUp',
          'PageDown',
          'PageUp',
        ].includes(event.key)
      ) {
        event.preventDefault();
      }

      return;
    }

    // So the page doesn't scroll, and the input doesn't move itself as well.
    event.preventDefault();

    if (this.#moveTo(value)) {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  };

  // After "pointerup" and "pointercancel" both, so a drag the browser takes
  // over, such as to scroll the page, still ends.
  #onLostPointerCapture = (event: PointerEvent) => {
    if (event.pointerId !== this.#drag?.pointerId) {
      return;
    }

    const isChanged = this.#drag.value !== this.value;

    this.#drag = undefined;
    this.#setState('dragging', false);

    if (isChanged) {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  };

  #onPointerDown = (event: PointerEvent) => {
    const divider = event.currentTarget as HTMLElement;

    // One drag at a time, so a second finger doesn't take over the first's.
    if (
      this.disabled ||
      event.button !== 0 ||
      isDragging(divider, this.#drag?.pointerId)
    ) {
      return;
    }

    // So the drag doesn't select text on its way. That also stops the input
    // being focused, so it's focused here instead, so the keyboard picks up
    // where the pointer leaves off.
    event.preventDefault();

    divider.setPointerCapture(event.pointerId);
    this.#isFocusingByPointer = true;
    this.#inputElementRef.value?.focus({ preventScroll: true });
    this.#isFocusingByPointer = false;

    this.#drag = { pointerId: event.pointerId, value: this.value };
    this.#setState('dragging', true);
    this.#moveToPointer(event);
  };

  #onPointerMove = (event: PointerEvent) => {
    if (event.pointerId === this.#drag?.pointerId) {
      this.#moveToPointer(event);
    }
  };

  // Safari on iOS can still scroll the page while the divider is dragged,
  // despite `touch-action: none`. A touch whose "touchstart" is canceled never
  // scrolls. Only on the divider, so a swipe up or down over the rest still
  // scrolls the page.
  #onTouchStart = (event: TouchEvent) => {
    if (!this.disabled) {
      event.preventDefault();
    }
  };

  #clamp(value: number) {
    return Math.min(Math.max(value, 0), 100);
  }

  // Moves the divider and reports "input" if that moved it. A caller that
  // commits the move reports "change" as well.
  #moveTo(value: number) {
    const clamped = this.#clamp(value);

    if (clamped === this.value) {
      return false;
    }

    this.value = clamped;
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));

    return true;
  }

  #moveToPointer(event: PointerEvent) {
    // The container, which the handlers that call this are on.
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();

    // At least a pixel, so a comparison with no size doesn't divide by zero.
    if (this.orientation === 'horizontal') {
      this.#moveTo(
        ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 100,
      );

      return;
    }

    const percentage =
      ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 100;

    this.#moveTo(this.#isRtl ? 100 - percentage : percentage);
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }
}
