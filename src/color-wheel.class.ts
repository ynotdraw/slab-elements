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
import {
  black,
  colorOf,
  toHex,
  withChanges,
  type Color,
} from './library/color.js';
import CustomValidity from './library/custom-validity.js';
import isDragging from './library/is-dragging.js';
import handleLabelClicks from './library/label-click.js';
import required from './library/required.js';
import styles from './color-wheel.styles.js';

/**
 * A ring of hues to pick a color's hue from, with no visual styles. It's one
 * of the parts of a color picker of your own, beside Color Area, Color Slider
 * and Color Swatch Picker.
 *
 * `value` is the whole color, as a lowercase hex color, "#rrggbb", or
 * "#rrggbbaa" when it isn't opaque, so it can be handed from one part to the
 * next. It takes "#rgb" and "#rgba" too, and anything else is taken as
 * "#000000", as a native color input takes it. Like a native input's `value`,
 * the attribute is the default and the property is the current value.
 *
 * A gray has no hue, so `hue` holds it apart from `value`: the wheel on a gray
 * turns, and dispatches "input" and "change", without changing `value`. Hand
 * `hue` along with `value` to keep the other parts on the same hue.
 *
 * The thumb holds a visually hidden range input, from 0 to 359 degrees, which
 * is what's focused and what a screenreader reads, so screenreaders on phones
 * can adjust it with a swipe up or down. It's named by `label`. The arrow keys
 * turn it by a degree, Page Up and Page Down by 36, going around past either
 * end, and Home and End go to 0 and 359. Red is at the top, and the hues go
 * around clockwise. Drag the thumb, or press anywhere on the wheel to move it
 * there.
 *
 * What makes it a color wheel is functional, so that's done here: the track
 * is a ring of every hue, `--color-wheel-thickness` thick, and the thumb is
 * placed on it. Give the wheel a size, and style the rest through its parts
 * and through `:state(disabled)`, `:state(dragging)` and `:state(error)`. The
 * thumb isn't focused itself, so while its input has visible focus it has a
 * `focus-visible` part for a focus ring. The wheel sets `--color-wheel-hue`,
 * `--color-wheel-opaque` and `--color-wheel-value` for styles of your own.
 *
 * Every color is a valid value, so it's never invalid on its own. For a rule
 * of your own, call `setCustomValidity()` or `setValidity()`. The validity
 * message shows in its description, as on Slider, once validity is reported.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {string} [value='#000000'] - Like a native input's `value`, the attribute is the default and the property is the current value. "#000000" when unset.
 *
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart description - Text about the wheel, and its validity message when it has one
 * @csspart focus-visible - The thumb, while its input has visible focus
 * @csspart label - The label
 * @csspart thumb - The thumb
 * @csspart track - The ring of hues
 * @csspart validity-message - The validity message, which says why the value is invalid
 * @csspart wheel - The wheel, around the track and the thumb
 *
 * @cssprop [--color-wheel-thickness=1.5rem] - How thick the ring of hues is, from its outer edge in. The thumb is centered on the ring.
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
 * @prop {number} hue - The hue, from 0 to 360, which a gray keeps though `value` can't say it. Setting it changes `value` unless the color is a gray.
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
 */
export default class ColorWheel extends LitElement {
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

  @property({ attribute: 'hide-label', reflect: true, type: Boolean })
  hideLabel = false;

  @property({ reflect: true, useDefault: true })
  name = '';

  /**
   * Like a native input's `value`, the attribute is the default and the
   * property is the current value. "#000000" when unset.
   *
   * @default '#000000'
   */
  @property({
    // A removed attribute is `null`, which is taken as "#000000" like any other
    // value that isn't a color.
    converter: { fromAttribute: (value: string | null) => value ?? '' },
  })
  get value(): string {
    return toHex(this.#color, true);
  }

  set value(value: string) {
    const old = this.value;
    this.#color = colorOf(value, this.#color) ?? black;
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
   * The hue, from 0 to 360, which a gray keeps though `value` can't say it.
   * Setting it changes `value` unless the color is a gray.
   *
   * @default 0
   */
  @property({ attribute: false, type: Number })
  get hue(): number {
    return this.#color.hue;
  }

  set hue(hue: number) {
    this.#color = withChanges(this.#color, { hue });
    this.requestUpdate();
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
    // 360 is 0 again, all the way around.
    const hue = Math.round(this.#color.hue) % 360;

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
        data-test="wheel"
        part="wheel"
        style=${styleMap({
          '--color-wheel-hue': String(this.#color.hue),
          '--color-wheel-opaque': toHex({ ...this.#color, alpha: 100 }, false),
          '--color-wheel-value': this.value,
        })}
        @lostpointercapture=${this.#onLostPointerCapture}
        @pointerdown=${this.#onPointerDown}
        @pointermove=${this.#onPointerMove}
        @touchstart=${this.#onTouchStart}
      >
        <!-- The wheel, around the track and the thumb -->
        <div part="track">
          <!-- The ring of hues -->
        </div>

        <div
          part=${this.isFocusVisible ? 'thumb focus-visible' : 'thumb'}
          @keydown=${this.#onKeydown}
        >
          <!--
            @part thumb - The thumb
            @part focus-visible - The thumb, while its input has visible focus
          -->
          <input
            aria-describedby="description"
            aria-invalid=${this.#customValidity.isShowingFeedback ? 'true' : 'false'}
            aria-valuetext="${hue}°"
            data-test="input"
            id="input"
            max="359"
            min="0"
            type="range"
            .value=${live(String(hue))}
            ?disabled=${this.#isDisabled}
            @blur=${this.#onBlur}
            @focus=${this.#onFocus}
            @input=${this.#onRangeInput}
            ${ref(this.#inputElementRef)}
          />
        </div>
      </div>

      <div id="description" part="description">
        <!-- Text about the wheel, and its validity message when it has one -->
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

  #color: Color = black;

  #customValidity = new CustomValidity(this, {
    anchor: () => this.#inputElementRef.value,
    internals: () => this.#internals,
    isDisabled: () => this.#isDisabled,
  });

  // The pointer dragging the thumb, when one is.
  #dragPointerId?: number;

  // The color before the pointer went down, to tell whether the drag changed
  // anything.
  #dragStart: Color = black;

  #inputElementRef = createRef<HTMLInputElement>();

  #internals: ElementInternals;

  get #isDisabled() {
    return this.disabled || this.isFormDisabled;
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
    const hue = Math.round(this.#color.hue) % 360;

    // Clockwise is up and to the right, whichever way the page reads, since
    // the wheel isn't flipped right-to-left.
    const values: Partial<Record<string, number>> = {
      ArrowDown: hue - 1,
      ArrowLeft: hue - 1,
      ArrowRight: hue + 1,
      ArrowUp: hue + 1,
      End: 359,
      Home: 0,
      PageDown: hue - 36,
      PageUp: hue + 36,
    };

    const next = values[event.key];

    if (this.#isDisabled || next === undefined) {
      return;
    }

    event.preventDefault(); // Prevent page scroll

    // Around past either end.
    this.#change((next + 360) % 360, true);
  };

  // After "pointerup" and "pointercancel" both, so a drag the browser takes
  // over, such as to scroll, still ends.
  #onLostPointerCapture = (event: PointerEvent) => {
    if (event.pointerId !== this.#dragPointerId) {
      return;
    }

    const start = this.#dragStart;
    const isChanged = start.hue !== this.#color.hue;

    this.#dragPointerId = undefined;
    this.#setState('dragging', false);

    if (isChanged) {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  };

  #onPointerDown = (event: PointerEvent) => {
    const wheel = event.currentTarget as HTMLElement;

    // One drag at a time, so a second finger doesn't take over the first's.
    if (
      this.#isDisabled ||
      event.button !== 0 ||
      isDragging(wheel, this.#dragPointerId)
    ) {
      return;
    }

    // So the drag doesn't select text on its way. That also stops the thumb
    // being focused, so it's focused below instead, so the keyboard picks up
    // where the pointer leaves off.
    event.preventDefault();

    this.#dragStart = this.#color;
    this.#dragPointerId = event.pointerId;
    this.#setState('dragging', true);

    wheel.setPointerCapture(event.pointerId);
    this.#moveTo(event, wheel);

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

  // Changes the hue, and reports "input" if that moved the thumb, and
  // "change" as well when `isCommitted`. A gray's hue moves the thumb without
  // changing `value`, so it's the hue that's compared.
  #change(hue: number, isCommitted: boolean) {
    const old = this.#color.hue;

    this.#color = withChanges(this.#color, { hue });
    this.requestUpdate();

    if (this.#color.hue === old) {
      return;
    }

    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));

    if (isCommitted) {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  }

  // The hue is the angle from the top of the wheel to the pointer, clockwise
  // around its center.
  #moveTo(event: PointerEvent, wheel: HTMLElement) {
    const { height, left, top, width } = wheel.getBoundingClientRect();
    const x = event.clientX - left - width / 2;
    const y = event.clientY - top - height / 2;
    const degrees = (Math.atan2(x, -y) * 180) / Math.PI;

    this.#change(Math.round(degrees + 360) % 360, false);
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  #updateFormValue() {
    this.#internals.setFormValue(
      this.#isDisabled || this.name === '' ? null : this.value,
    );
  }
}
