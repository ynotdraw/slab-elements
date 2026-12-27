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
import { when } from 'lit/directives/when.js';
import LitElement from './library/lit-element.js';
import slab from './library/version.js';
import afterReflection from './library/after-reflection.js';
import AriaForwarding from './library/aria-forwarding.js';
import CustomValidity from './library/custom-validity.js';
import isDragging from './library/is-dragging.js';
import handleLabelClicks from './library/label-click.js';
import decimalPlaces from './library/decimal-places.js';
import required from './library/required.js';
import styles from './angle-slider.styles.js';

/**
 * A dial to pick an angle from, such as a rotation or a gradient's direction,
 * with no visual styles.
 *
 * `value` is the angle in degrees, from 0 up to 360, as a string, as a native
 * range input's is. 0 is at the top, and the angles go around clockwise. It
 * snaps to `step`, 1 unless set, and goes around past either end, so 360 is
 * 0 again and -90 is 270. Anything that isn't a number is taken as 0. Like a
 * native input's `value`, the attribute is the default and the property is
 * the current value.
 *
 * The thumb holds a visually hidden range input, from 0 to the last step
 * before 360, which is what's focused and what a screenreader reads, so
 * screenreaders on phones can adjust it with a swipe up or down. It's named by
 * `label`, and reads in degrees, "90°", unless `formatValue` says otherwise.
 * The arrow keys turn it by a step, Page Up and Page Down by about 36 degrees,
 * going around past either end, and Home and End go to 0 and the last step.
 * Drag the thumb, or press anywhere on the dial to turn it there.
 *
 * What makes it a dial is functional, so that's done here: the dial is as
 * tall as it's wide, and its needle turns to the angle, with the thumb at its
 * end at the dial's edge. Give the dial a size, and style the rest through its
 * parts and through `:state(disabled)`, `:state(dragging)` and
 * `:state(error)`. The thumb isn't focused itself, so while its input has
 * visible focus it has a `focus-visible` part for a focus ring. The dial sets
 * `--angle-slider-value`, the angle as a number, for styles of your own.
 *
 * Every angle is a valid value, so it's never invalid on its own. For a rule
 * of your own, call `setCustomValidity()` or `setValidity()`. The validity
 * message shows in its description, as on Slider, once validity is reported.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {number} [step] - How many degrees apart the angles it snaps to are, counting from 0, as a range input's `step`. 1 when unset, or when it isn't a number above 0.
 * @attr {string} [value='0'] - Like a native input's `value`, the attribute is the default and the property is the current value. It's always on a step and from 0 up to 360, so it's never outside the circle or off a step. "0" when unset.
 *
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart description - Text about the dial, and its validity message when it has one
 * @csspart dial - The dial, around the value text and the needle
 * @csspart focus-visible - The thumb, while its input has visible focus
 * @csspart label - The label
 * @csspart needle - From the dial's center to its edge, turned to the angle, with the thumb at its end
 * @csspart thumb - The thumb, at the end of the needle
 * @csspart validity-message - The validity message, which says why the value is invalid
 * @csspart value-text - The angle, as formatValue says it, in the dial's center. Screenreaders read the thumb's input instead.
 *
 * @cssstate disabled - While it's disabled.
 * @cssstate dragging - While the user drags its thumb.
 * @cssstate error - While it's invalid and its validity message shows, which is once its validity is reported, as when its form is submitted.
 *
 * @fires {Event} change - When the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} input - As the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} invalid - When a check finds its value invalid, as a native control's does. Cancel it to leave the validity message unshown, after a blur, a submit or `reportValidity()`, and focus where it is.
 *
 * @prop {string} defaultValue - The value it starts with, and goes back to when its form resets. It's the `value` attribute, as a native input's `defaultValue` is, so setting it sets the attribute, and `value` with it.
 *
 * @readonly
 * @prop {HTMLFormElement | null} form - The form it belongs to, or `null`.
 *
 * @prop {(value: number) => string | undefined} formatValue - What screenreaders read for the angle, and what the dial shows, such as "90 degrees" or "East" rather than "90°". The angle in degrees, "90°", when unset.
 *
 * @readonly
 * @prop {NodeList} labels - The `<label>` elements associated with it, as a native control's `labels`: each `<label for>` that names its `id`, and a `<label>` around it.
 *
 * @readonly
 * @prop {string} validationMessage - What's wrong, as the validity message says it: the message given to `setCustomValidity()` or `setValidity()`. Empty while it's valid.
 *
 * @readonly
 * @prop {ValidityState} validity - Its `ValidityState`, as a native control's.
 *
 * @prop {number} valueAsNumber - `value` as a number, as on a native range input.
 *
 * @readonly
 * @prop {boolean} willValidate - Whether its validity is checked when its form submits. It isn't while it's disabled or read-only.
 *
 * @method checkValidity - Whether its value is valid. Dispatches "invalid" when it isn't, as a native control's does.
 * @returns boolean
 *
 * @method formDisabledCallback - Called by the browser when an ancestor `<fieldset>` is disabled or enabled. Not for calling yourself.
 * @param {boolean} isDisabled
 *
 * @method formResetCallback - Called by the browser when its form resets. Not for calling yourself.
 *
 * @method formStateRestoreCallback - Called by the browser when it restores the value, such as after the back button. Not for calling yourself.
 * @param {string | File | FormData | null} state
 *
 * @method reportValidity - Whether its value is valid. When it isn't, dispatches "invalid" and shows the validity message, as a native control's does.
 * @returns boolean
 *
 * @method resetValidityFeedback - Clears the validity feedback without changing `validity`.
 *
 * @method setCustomValidity - Makes it invalid with a message of your own, or valid again with an empty one, as a native control's does.
 * @param {string} message
 *
 * @method setValidity - Sets its validity and message, as `ElementInternals.setValidity()` does, for checks of your own beyond `setCustomValidity()`.
 * @param {ValidityStateFlags} [flags]
 * @param {string} [message]
 *
 * @method stepDown - Turns it counterclockwise by `step` times `count`, going around past 0, as a native range input's `stepDown()` steps it down. Like a native input's, it dispatches no events.
 * @param {number} [count]
 *
 * @method stepUp - Turns it clockwise by `step` times `count`, going around past 360, as a native range input's `stepUp()` steps it up. Like a native input's, it dispatches no events.
 * @param {number} [count]
 */
export default class AngleSlider extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  @property({ reflect: true })
  @required
  label?: string;

  @property({ reflect: true, type: Boolean })
  disabled = false;

  /**
   * What screenreaders read for the angle, and what the dial shows, such as
   * "90 degrees" or "East" rather than "90°". The angle in degrees, "90°",
   * when unset.
   */
  @property({ attribute: false })
  formatValue?: (value: number) => string;

  @property({ attribute: 'hide-label', reflect: true, type: Boolean })
  hideLabel = false;

  @property({ reflect: true, useDefault: true })
  name = '';

  /**
   * How many degrees apart the angles it snaps to are, counting from 0, as a
   * range input's `step`. 1 when unset, or when it isn't a number above 0.
   */
  @property({ reflect: true, type: Number })
  step?: number;

  /**
   * Like a native input's `value`, the attribute is the default and the
   * property is the current value. It's always on a step and from 0 up to
   * 360, so it's never outside the circle or off a step. "0" when unset.
   *
   * @default '0'
   */
  @property({
    // A removed attribute is `null`, which is taken as 0 like any other value
    // that isn't a number.
    converter: { fromAttribute: (value: string | null) => value ?? '' },
  })
  get value(): string {
    return String(this.#value);
  }

  set value(value: string) {
    const old = this.value;
    this.#requested = Number(value);
    this.#value = this.#snap(this.#requested);
    this.requestUpdate('value', old);
  }

  /** @default '' */
  @property({ attribute: false })
  get defaultValue(): string {
    return this.getAttribute('value') ?? '';
  }

  set defaultValue(value: string) {
    this.setAttribute('value', value);
  }

  /**
   * `value` as a number, as on a native range input.
   *
   * @default 0
   */
  @property({ attribute: false, type: Number })
  get valueAsNumber(): number {
    return this.#value;
  }

  set valueAsNumber(value: number) {
    this.value = String(value);
  }

  @property({ attribute: 'custom-validity' })
  customValidity?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  get form(): HTMLFormElement | null {
    return this.#internals.form;
  }

  get labels(): NodeList {
    return this.#internals.labels;
  }

  /**
   * What's wrong, as the validity message says it: the message given to
   * `setCustomValidity()` or `setValidity()`. Empty while it's valid.
   */
  get validationMessage(): string {
    return this.#customValidity.validationMessage;
  }

  get validity(): ValidityState {
    return this.#internals.validity;
  }

  get willValidate(): boolean {
    return this.#internals.willValidate;
  }

  checkValidity(): boolean {
    return this.#customValidity.checkValidity();
  }

  override focus(options?: FocusOptions) {
    this.#inputElementRef.value?.focus(options);
  }

  formDisabledCallback(isDisabled: boolean): void {
    afterReflection(() => {
      this.isFormDisabled = isDisabled;
    });
  }

  formResetCallback(): void {
    this.value = this.getAttribute('value') ?? '';
    this.resetValidityFeedback();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    // It's only ever given what `#updateFormValue()` set, which is a string or
    // nothing.
    this.value = typeof state === 'string' ? state : '';
  }

  override render() {
    const text = this.#text();

    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    //
    // There's no `role` or `aria-value*` on the thumb. Its range input is a
    // slider to the platform already, with its value, minimum and maximum.
    return html`<label for="input" part="label">
        <!-- The label -->
        ${this.label}
      </label>

      <div
        data-test="dial"
        part="dial"
        style=${styleMap({ '--angle-slider-value': this.value })}
        @lostpointercapture=${this.#onLostPointerCapture}
        @pointerdown=${this.#onPointerDown}
        @pointermove=${this.#onPointerMove}
        @touchstart=${this.#onTouchStart}
      >
        <!-- The dial, around the value text and the needle -->
        <div aria-hidden="true" data-test="value-text" part="value-text">
          <!-- The angle, as formatValue says it, in the dial's center. Screenreaders read the thumb's input instead. -->
          ${text}
        </div>

        <div part="needle">
          <!-- From the dial's center to its edge, turned to the angle, with the thumb at its end -->
          <div
            part=${this.isFocusVisible ? 'thumb focus-visible' : 'thumb'}
            @keydown=${this.#onKeydown}
          >
            <!--
              @part thumb - The thumb, at the end of the needle
              @part focus-visible - The thumb, while its input has visible focus
            -->
            <input
              aria-describedby="description"
              aria-invalid=${this.#customValidity.isShowingFeedback ? 'true' : 'false'}
              aria-valuetext=${text}
              data-test="input"
              id="input"
              max=${this.#max}
              min="0"
              step=${this.#step}
              type="range"
              .value=${live(this.value)}
              ?disabled=${this.#isDisabled}
              @blur=${this.#onBlur}
              @focus=${this.#onFocus}
              @input=${this.#onRangeInput}
              ${ref(this.#inputElementRef)}
            />
          </div>
        </div>
      </div>

      <div id="description" part="description">
        <!-- Text about the dial, and its validity message when it has one -->
        <slot name="description">
          <!-- @type {Element | string} -->
        </slot>

        ${when(
          this.#customValidity.isShowingFeedback && this.validationMessage,
          () =>
            html`<span data-test="validity-message" part="validity-message">
              <slot name="validity-message">
                <!-- @type {Element | string} -->
                ${this.validationMessage}
              </slot>
            </span>`,
        )}
      </div>`;
  }

  reportValidity(): boolean {
    return this.#customValidity.reportValidity();
  }

  // So its form data is current as soon as a property is set, as a native
  // control's is, rather than an update later.
  override requestUpdate(
    ...parameters: Parameters<LitElement['requestUpdate']>
  ) {
    super.requestUpdate(...parameters);

    // Its private fields aren't set until it's constructed, nor its
    // template rendered until its first update.
    if (this.hasUpdated) {
      this.#updateFormValue();
    }
  }

  /**
   * Clears the validity feedback without changing `validity`.
   */
  resetValidityFeedback(): void {
    this.#customValidity.resetFeedback();
  }

  setCustomValidity(message: string): void {
    this.#customValidity.setCustomValidity(message);
  }

  setValidity(flags?: ValidityStateFlags, message?: string): void {
    this.#customValidity.setValidity(flags, message);
  }

  /**
   * Turns it counterclockwise by `step` times `count`, going around past 0, as
   * a native range input's `stepDown()` steps it down. Like a native input's,
   * it dispatches no events.
   */
  stepDown(count?: number): void {
    this.#turn(-1, count);
  }

  /**
   * Turns it clockwise by `step` times `count`, going around past 360, as a
   * native range input's `stepUp()` steps it up. Like a native input's, it
   * dispatches no events.
   */
  stepUp(count?: number): void {
    this.#turn(1, count);
  }

  // Untyped because `isFormDisabled` is private, and `PropertyValues<this>`
  // only knows public keys.
  override updated(changes: PropertyValues) {
    if (changes.has('disabled') || changes.has('isFormDisabled')) {
      this.#setState('disabled', this.#isDisabled);
    }

    this.#setState('error', this.#customValidity.isShowingFeedback);
    this.#updateFormValue();
  }

  override willUpdate(changes: PropertyValues) {
    // A new step snaps the angle again, from the one asked for, as a range
    // input snaps its value again from the attribute.
    if (changes.has('step')) {
      this.#value = this.#snap(this.#requested);
    }

    // `custom-validity` is `setCustomValidity()` from markup. Its message shows
    // at once, rather than once validity is reported, since it's an error the
    // page already knows about, such as one from a server.
    if (changes.has('customValidity')) {
      this.#customValidity.setCustomValidity(this.customValidity ?? '');

      if (this.customValidity) {
        this.#customValidity.showFeedback();
      }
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
    handleLabelClicks(this);
  }

  // The thumb isn't focused itself, so it can't match `:focus-visible`.
  @state()
  private isFocusVisible = false;

  @state()
  private isFormDisabled = false;

  // A consumer's `aria-*`, and Tooltip's, Popover's and Menu's, on the host.
  // It does its work through the host's lifecycle, so nothing calls it.
  // eslint-disable-next-line no-unused-private-class-members
  #ariaForwarding = new AriaForwarding(this, {
    target: () => this.#inputElementRef.value,
  });

  #customValidity = new CustomValidity(this, {
    anchor: () => this.#inputElementRef.value,
    internals: () => this.#internals,
    isDisabled: () => this.#isDisabled,
  });

  // The pointer dragging the thumb, when one is.
  #dragPointerId?: number;

  // The angle before the pointer went down, to tell whether the drag changed
  // anything.
  #dragStart = 0;

  #inputElementRef = createRef<HTMLInputElement>();

  #internals: ElementInternals;

  // The angle last asked for, before it was snapped, so a new `step` snaps it
  // again from there.
  #requested = 0;

  #value = 0;

  // How many decimal places `step` has, so a sum of steps such as 0.1 + 0.2
  // is rounded back onto the step rather than left at 0.30000000000000004.
  get #decimals() {
    return decimalPlaces(this.#step);
  }

  get #isDisabled() {
    return this.disabled || this.isFormDisabled;
  }

  // The last step before 360, which is 0 again.
  get #max() {
    // A hair under, so a step that goes into 360 a whole number of times,
    // such as 0.1, isn't counted once too often after floating point error.
    return this.#round((Math.ceil(360 / this.#step - 1e-9) - 1) * this.#step);
  }

  get #step() {
    const step = this.step;
    return step !== undefined && Number.isFinite(step) && step > 0 ? step : 1;
  }

  #onBlur = () => {
    this.isFocusVisible = false;
    this.#customValidity.reportOnBlur();
  };

  #onFocus = (event: FocusEvent) => {
    this.isFocusVisible = (event.target as HTMLElement).matches(
      ':focus-visible',
    );
  };

  #onKeydown = (event: KeyboardEvent) => {
    const step = this.#step;
    const value = this.#value;

    // About a tenth of the way around, as a range input's Page Up is a tenth
    // of its range, but on a step.
    const page = step * Math.max(1, Math.round(36 / step));

    // Clockwise is up and to the right, whichever way the page reads, since
    // the dial isn't flipped right-to-left.
    const values: Partial<Record<string, number>> = {
      ArrowDown: value - step,
      ArrowLeft: value - step,
      ArrowRight: value + step,
      ArrowUp: value + step,
      End: this.#max,
      Home: 0,
      PageDown: value - page,
      PageUp: value + page,
    };

    const next = values[event.key];

    if (this.#isDisabled || next === undefined) {
      return;
    }

    event.preventDefault(); // Prevent page scroll
    this.#change(next, true);
  };

  // After "pointerup" and "pointercancel" both, so a drag the browser takes
  // over, such as to scroll, still ends.
  #onLostPointerCapture = (event: PointerEvent) => {
    if (event.pointerId !== this.#dragPointerId) {
      return;
    }

    this.#dragPointerId = undefined;
    this.#setState('dragging', false);

    if (this.#dragStart !== this.#value) {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  };

  #onPointerDown = (event: PointerEvent) => {
    const dial = event.currentTarget as HTMLElement;

    // One drag at a time, so a second finger doesn't take over the first's.
    if (
      this.#isDisabled ||
      event.button !== 0 ||
      isDragging(dial, this.#dragPointerId)
    ) {
      return;
    }

    // So the drag doesn't select text on its way. That also stops the thumb
    // being focused, so it's focused below instead, so the keyboard picks up
    // where the pointer leaves off.
    event.preventDefault();

    this.#dragStart = this.#value;
    this.#dragPointerId = event.pointerId;
    this.#setState('dragging', true);

    dial.setPointerCapture(event.pointerId);
    this.#moveTo(event, dial);

    // Without scrolling, since the thumb is already where the pointer is.
    this.#inputElementRef.value?.focus({ preventScroll: true });
  };

  #onPointerMove = (event: PointerEvent) => {
    if (event.pointerId === this.#dragPointerId) {
      this.#moveTo(event, event.currentTarget as HTMLElement);
    }
  };

  // Only from a screenreader, such as one on a phone after a swipe up or down:
  // the arrow keys are handled on the thumb, and the input is hidden from the
  // pointer. Each is a step taken and let go of, like a key, so it reports
  // "change" as well.
  #onRangeInput = (event: Event) => {
    const input = event.target as HTMLInputElement;

    // "input" composes, so it would escape alongside the host's own.
    event.stopPropagation();

    this.#change(Number(input.value), true);

    // Rendered again even when nothing changed, so the input goes back to the
    // value it's kept to.
    this.requestUpdate();
  };

  // Safari on iOS can still scroll the page while a thumb is dragged, despite
  // `touch-action: none`. A touch whose "touchstart" is canceled never
  // scrolls, and canceling it leaves pointer events alone, so the drag still
  // works.
  #onTouchStart = (event: TouchEvent) => {
    if (!this.#isDisabled) {
      event.preventDefault();
    }
  };

  // Turns it, and reports "input" if that moved it, and "change" as well when
  // `isCommitted`.
  #change(angle: number, isCommitted: boolean) {
    const old = this.value;

    this.#requested = angle;
    this.#value = this.#snap(angle);

    if (this.value === old) {
      return;
    }

    this.requestUpdate('value', old);
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));

    if (isCommitted) {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  }

  // The angle is the one from the top of the dial to the pointer, clockwise
  // around its center.
  #moveTo(event: PointerEvent, dial: HTMLElement) {
    const { height, left, top, width } = dial.getBoundingClientRect();
    const x = event.clientX - left - width / 2;
    const y = event.clientY - top - height / 2;

    this.#change((Math.atan2(x, -y) * 180) / Math.PI, false);
  }

  #round(value: number) {
    return Number(value.toFixed(this.#decimals));
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // Onto the circle first, so -90 is 270, and then onto the nearest step. One
  // that rounds up to 360 is 0 again.
  #snap(angle: number) {
    if (!Number.isFinite(angle)) {
      return 0;
    }

    const step = this.#step;
    const around = ((angle % 360) + 360) % 360;
    const snapped = this.#round(Math.round(around / step) * step);

    return snapped >= 360 ? 0 : snapped;
  }

  #text() {
    return this.formatValue?.(this.#value) ?? `${this.value}°`;
  }

  // For `stepUp()` and `stepDown()`, which take one step when given no count,
  // as a native input's do.
  #turn(direction: -1 | 1, count = 1) {
    this.valueAsNumber = this.#value + direction * this.#step * count;
  }

  #updateFormValue() {
    this.#internals.setFormValue(
      this.#isDisabled || this.name === '' ? null : this.value,
    );
  }
}
