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
  clamp,
  colorOf,
  toHex,
  withChanges,
  type Color,
} from './library/color.js';
import CustomValidity from './library/custom-validity.js';
import isDragging from './library/is-dragging.js';
import handleLabelClicks from './library/label-click.js';
import required from './library/required.js';
import StringsController, { colorAreaStrings } from './library/strings.js';
import styles from './color-area.styles.js';

/**
 * A two-dimensional area for a color's saturation and brightness, with no
 * visual styles. It's one of the parts Color Picker is made of, for a picker
 * of your own, beside Color Slider, Color Wheel and Color Swatch Picker.
 *
 * `value` is the whole color, as a lowercase hex color, "#rrggbb", or
 * "#rrggbbaa" when it isn't opaque, so it can be handed from one part to the
 * next. It takes "#rgb" and "#rgba" too, and anything else is taken as
 * "#000000", as a native color input takes it. Like a native input's `value`,
 * the attribute is the default and the property is the current value.
 *
 * A gray has no hue, so `hue` holds it apart from `value`. Hand `hue` along
 * with `value` from a hue slider or wheel, so the area shows the hue it's on
 * even while the color is a gray.
 *
 * The thumb holds a visually hidden range input, which is what's focused and
 * what a screenreader reads. Its value is the saturation, and its value text
 * is the saturation and brightness. Left and Right change saturation, and Up
 * and Down change brightness. A second input for the brightness is left out
 * of the tab order, since the arrow keys already change both, so a
 * screenreader on a phone can swipe to it. The arrow keys step by one, Page Up
 * and Page Down by ten, and Home and End move saturation to either end. Drag
 * the thumb, or press anywhere in the area to move it there.
 *
 * What makes it a color area is functional, so that's done here: it's the
 * hue from white to fully saturated, darkening toward black, and the thumb is
 * placed in it. Give the area a size, and style the rest through its parts
 * and through `:state(disabled)`, `:state(dragging)` and `:state(error)`. The
 * thumb isn't focused itself, so while an input has visible focus it has a
 * `focus-visible` part for a focus ring. The area sets `--color-area-hue`,
 * `--color-area-opaque` and `--color-area-value` for styles of your own.
 *
 * Every color is a valid value, so it's never invalid on its own. For a rule
 * of your own, call `setCustomValidity()` or `setValidity()`. The validity
 * message shows in its description, as on Slider, once validity is reported.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {string} [brightness-label] - Read before the brightness. "Brightness" in English when unset.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {string} [saturation-label] - Read before the saturation. "Saturation" in English when unset.
 * @attr {string} [value='#000000'] - Like a native input's `value`, the attribute is the default and the property is the current value. "#000000" when unset.
 *
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart area - The saturation and brightness area
 * @csspart description - Text about the area, and its validity message when it has one
 * @csspart focus-visible - The thumb, while an input has visible focus
 * @csspart label - The label
 * @csspart thumb - The thumb
 * @csspart validity-message - The validity message, which says why the value is invalid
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
export default class ColorArea extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  @property({ reflect: true })
  @required
  label?: string;

  /**
   * Read before the brightness. "Brightness" in English when unset.
   */
  @property({ attribute: 'brightness-label', reflect: true })
  brightnessLabel?: string;

  @property({ reflect: true, type: Boolean })
  disabled = false;

  @property({ attribute: 'hide-label', reflect: true, type: Boolean })
  hideLabel = false;

  @property({ reflect: true, useDefault: true })
  name = '';

  /**
   * Read before the saturation. "Saturation" in English when unset.
   */
  @property({ attribute: 'saturation-label', reflect: true })
  saturationLabel?: string;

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
    const { brightness, saturation } = this.#color;
    const saturationText = `${this.saturationLabel ?? this.#strings.value.colorAreaSaturation} ${Math.round(saturation)}%`;
    const brightnessText = `${this.brightnessLabel ?? this.#strings.value.colorAreaBrightness} ${Math.round(brightness)}%`;

    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    //
    // There's no `role` or `aria-value*` on the thumb. Its range inputs are
    // sliders to the platform already, with their values, minimums and
    // maximums.
    return html`<label for="input" id="label" part="label">
        <!-- The label -->
        ${this.label}
      </label>

      <div
        data-test="area"
        part="area"
        style=${styleMap({
          '--color-area-hue': String(this.#color.hue),
          '--color-area-opaque': toHex({ ...this.#color, alpha: 100 }, false),
          '--color-area-value': this.value,
        })}
        @lostpointercapture=${this.#onLostPointerCapture}
        @pointerdown=${this.#onPointerDown}
        @pointermove=${this.#onPointerMove}
        @touchstart=${this.#onTouchStart}
      >
        <!-- The saturation and brightness area -->
        <div
          part=${this.isFocusVisible ? 'thumb focus-visible' : 'thumb'}
          style=${styleMap({
            insetBlockStart: `${100 - brightness}%`,
            insetInlineStart: `${saturation}%`,
          })}
          @keydown=${this.#onKeydown}
        >
          <!--
            @part thumb - The thumb
            @part focus-visible - The thumb, while an input has visible focus
          -->
          <input
            aria-describedby="description"
            aria-invalid=${this.#customValidity.isShowingFeedback ? 'true' : 'false'}
            aria-valuetext="${saturationText}, ${brightnessText}"
            data-channel="saturation"
            data-test="input"
            id="input"
            max="100"
            min="0"
            type="range"
            .value=${live(String(Math.round(saturation)))}
            ?disabled=${this.#isDisabled}
            @blur=${this.#onBlur}
            @focus=${this.#onFocus}
            @input=${this.#onRangeInput}
            ${ref(this.#inputElementRef)}
          />

          <input
            aria-describedby="description"
            aria-invalid=${this.#customValidity.isShowingFeedback ? 'true' : 'false'}
            aria-label=${this.brightnessLabel ?? this.#strings.value.colorAreaBrightness}
            aria-labelledby="label brightness"
            aria-valuetext=${brightnessText}
            data-channel="brightness"
            id="brightness"
            max="100"
            min="0"
            tabindex="-1"
            type="range"
            .value=${live(String(Math.round(brightness)))}
            ?disabled=${this.#isDisabled}
            @blur=${this.#onBlur}
            @focus=${this.#onFocus}
            @input=${this.#onRangeInput}
          />
        </div>
      </div>

      <div id="description" part="description">
        <!-- Text about the area, and its validity message when it has one -->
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

  #strings = new StringsController(this, colorAreaStrings);

  get #isDisabled() {
    return this.disabled || this.isFormDisabled;
  }

  get #isRtl() {
    return getComputedStyle(this).direction === 'rtl';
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
    const brightness = Math.round(this.#color.brightness);
    const saturation = Math.round(this.#color.saturation);

    // Left and Right move the thumb that way. So in a right-to-left area,
    // where saturation increases leftward, Left increases it.
    const inlineStep = this.#isRtl ? -1 : 1;

    const changes: Partial<Record<string, Partial<Color>>> = {
      ArrowDown: { brightness: brightness - 1 },
      ArrowLeft: { saturation: saturation - inlineStep },
      ArrowRight: { saturation: saturation + inlineStep },
      ArrowUp: { brightness: brightness + 1 },
      End: { saturation: 100 },
      Home: { saturation: 0 },
      PageDown: { brightness: brightness - 10 },
      PageUp: { brightness: brightness + 10 },
    };

    const change = changes[event.key];

    if (this.#isDisabled || !change) {
      return;
    }

    event.preventDefault(); // Prevent page scroll
    this.#change(change, true);
  };

  // After "pointerup" and "pointercancel" both, so a drag the browser takes
  // over, such as to scroll, still ends.
  #onLostPointerCapture = (event: PointerEvent) => {
    if (event.pointerId !== this.#dragPointerId) {
      return;
    }

    const start = this.#dragStart;

    const isChanged =
      start.saturation !== this.#color.saturation ||
      start.brightness !== this.#color.brightness;

    this.#dragPointerId = undefined;
    this.#setState('dragging', false);

    if (isChanged) {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  };

  #onPointerDown = (event: PointerEvent) => {
    const area = event.currentTarget as HTMLElement;

    // One drag at a time, so a second finger doesn't take over the first's.
    if (
      this.#isDisabled ||
      event.button !== 0 ||
      isDragging(area, this.#dragPointerId)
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

    area.setPointerCapture(event.pointerId);
    this.#moveTo(event, area);

    // Without scrolling, since the thumb is already where the pointer is.
    this.#inputElementRef.value?.focus({ preventScroll: true });
  };

  #onPointerMove = (event: PointerEvent) => {
    if (event.pointerId === this.#dragPointerId) {
      this.#moveTo(event, event.currentTarget as HTMLElement);
    }
  };

  // Only from a screenreader, such as one on a phone after a swipe up or down:
  // the arrow keys are handled on the thumb, and the inputs are hidden from
  // the pointer. Each is a step taken and let go of, like a key, so it reports
  // "change" as well.
  #onRangeInput = (event: Event) => {
    const input = event.target as HTMLInputElement;
    const channel = input.dataset.channel as 'brightness' | 'saturation';

    // "input" composes, so it would escape alongside the host's own.
    event.stopPropagation();

    this.#change({ [channel]: Number(input.value) }, true);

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

  // Changes the color, kept in range, and reports "input" if that moved the
  // thumb, and "change" as well when `isCommitted`. Black's saturation moves
  // the thumb without changing `value`, so it's the channels that are
  // compared.
  #change(changes: Partial<Color>, isCommitted: boolean) {
    const { brightness, saturation } = this.#color;

    this.#color = withChanges(this.#color, changes);
    this.requestUpdate();

    if (
      this.#color.saturation === saturation &&
      this.#color.brightness === brightness
    ) {
      return;
    }

    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));

    if (isCommitted) {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  }

  #moveTo(event: PointerEvent, area: HTMLElement) {
    const { height, left, top, width } = area.getBoundingClientRect();
    const x = clamp((event.clientX - left) / Math.max(width, 1), 0, 1);
    const y = clamp((event.clientY - top) / Math.max(height, 1), 0, 1);

    // The start is on the right in a right-to-left area.
    const inline = this.#isRtl ? 1 - x : x;

    this.#change(
      {
        brightness: Math.round((1 - y) * 100),
        saturation: Math.round(inline * 100),
      },
      false,
    );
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
