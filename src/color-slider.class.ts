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
  maximums,
  toHex,
  withChanges,
  type Color,
} from './library/color.js';
import CustomValidity from './library/custom-validity.js';
import isDragging from './library/is-dragging.js';
import handleLabelClicks from './library/label-click.js';
import required from './library/required.js';
import styles from './color-slider.styles.js';

/**
 * A slider for one channel of a color, with no visual styles: its hue,
 * saturation, brightness or alpha, as `channel` says. It's one of the parts
 * Color Picker is made of, for a picker of your own, beside Color Area, Color
 * Wheel and Color Swatch Picker.
 *
 * `value` is the whole color, as a lowercase hex color, "#rrggbb", or
 * "#rrggbbaa" when it isn't opaque, so it can be handed from one part to the
 * next. It takes "#rgb" and "#rgba" too, and anything else is taken as
 * "#000000", as a native color input takes it. Like a native input's `value`,
 * the attribute is the default and the property is the current value.
 *
 * A gray has no hue, so `hue` holds it apart from `value`: a hue slider on a
 * gray moves, and dispatches "input" and "change", without changing `value`.
 * Hand `hue` along with `value` to keep the other parts on the same hue.
 *
 * The thumb holds a visually hidden range input, which is what's focused and
 * what a screenreader reads, so screenreaders on phones can adjust it with a
 * swipe up or down. It's named by `label`. The arrow keys step by one, Page Up
 * and Page Down by a tenth, and Home and End go to either end. Drag the thumb,
 * or press anywhere along the track to move it there.
 *
 * What makes it a color slider is functional, so that's done here: the track
 * runs through the channel's colors, from no hue to all of them, from gray to
 * the color, from black to the color, or from clear to opaque, and the thumb
 * is placed along it. Give the track a size, and style the rest through its
 * parts and through `:state(disabled)`, `:state(dragging)` and
 * `:state(error)`. The thumb isn't focused itself, so while its input has
 * visible focus it has a `focus-visible` part for a focus ring. The track sets
 * `--color-slider-hue`, `--color-slider-opaque`, `--color-slider-stops` and
 * `--color-slider-value` for styles of your own.
 *
 * Every color is a valid value, so it's never invalid on its own. For a rule
 * of your own, call `setCustomValidity()` or `setValidity()`. The validity
 * message shows in its description, as on Slider, once validity is reported.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {'alpha'|'brightness'|'hue'|'saturation'} [channel='hue'] - The channel it changes: "hue", "saturation", "brightness" or "alpha".
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {string} [value='#000000'] - Like a native input's `value`, the attribute is the default and the property is the current value. "#000000" when unset.
 *
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart description - Text about the slider, and its validity message when it has one
 * @csspart focus-visible - The thumb, while its input has visible focus
 * @csspart label - The label
 * @csspart thumb - The thumb
 * @csspart track - The track, through the channel's colors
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
export default class ColorSlider extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  @property({ reflect: true })
  @required
  label?: string;

  /**
   * The channel it changes: "hue", "saturation", "brightness" or "alpha".
   */
  @property({ reflect: true, useDefault: true })
  channel: 'alpha' | 'brightness' | 'hue' | 'saturation' = 'hue';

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
    const channel = this.#channel;
    const maximum = maximums[channel];
    const current = this.#color[channel];
    const opaque = toHex({ ...this.#color, alpha: 100 }, false);

    // The colors along the track, from its start to its end.
    const stops = {
      alpha: [toHex({ ...this.#color, alpha: 0 }, true), opaque],
      brightness: [
        '#000000',
        toHex({ ...this.#color, alpha: 100, brightness: 100 }, false),
      ],
      hue: ['#f00', '#ff0', '#0f0', '#0ff', '#00f', '#f0f', '#f00'],
      saturation: [
        toHex({ ...this.#color, alpha: 100, saturation: 0 }, false),
        toHex({ ...this.#color, alpha: 100, saturation: 100 }, false),
      ],
    }[channel];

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
        data-test="track"
        part="track"
        style=${styleMap({
          '--color-slider-hue': String(this.#color.hue),
          '--color-slider-opaque': opaque,
          '--color-slider-stops': stops.join(', '),
          '--color-slider-value': this.value,
        })}
        @lostpointercapture=${this.#onLostPointerCapture}
        @pointerdown=${this.#onPointerDown}
        @pointermove=${this.#onPointerMove}
        @touchstart=${this.#onTouchStart}
      >
        <!-- The track, through the channel's colors -->
        <div
          part=${this.isFocusVisible ? 'thumb focus-visible' : 'thumb'}
          style=${styleMap({
            insetInlineStart: `${(current / maximum) * 100}%`,
          })}
          @keydown=${this.#onKeydown}
        >
          <!--
            @part thumb - The thumb
            @part focus-visible - The thumb, while its input has visible focus
          -->
          <input
            aria-describedby="description"
            aria-invalid=${this.#customValidity.isShowingFeedback ? 'true' : 'false'}
            aria-valuetext=${
              channel === 'hue'
                ? `${Math.round(current)}°`
                : `${Math.round(current)}%`
            }
            data-test="input"
            id="input"
            max=${maximum}
            min="0"
            type="range"
            .value=${live(String(Math.round(current)))}
            ?disabled=${this.#isDisabled}
            @blur=${this.#onBlur}
            @focus=${this.#onFocus}
            @input=${this.#onRangeInput}
            ${ref(this.#inputElementRef)}
          />
        </div>
      </div>

      <div id="description" part="description">
        <!-- Text about the slider, and its validity message when it has one -->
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

  // One that isn't a channel is taken as "hue", the default.
  get #channel(): keyof Color {
    return Object.hasOwn(maximums, this.channel) ? this.channel : 'hue';
  }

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
    const channel = this.#channel;
    const value = Math.round(this.#color[channel]);
    const maximum = maximums[channel];

    // Left and Right move the thumb that way. So in a right-to-left slider,
    // where the channel increases leftward, Left increases it.
    const inlineStep = this.#isRtl ? -1 : 1;

    const values: Partial<Record<string, number>> = {
      ArrowDown: value - 1,
      ArrowLeft: value - inlineStep,
      ArrowRight: value + inlineStep,
      ArrowUp: value + 1,
      End: maximum,
      Home: 0,
      PageDown: value - maximum / 10,
      PageUp: value + maximum / 10,
    };

    const next = values[event.key];

    if (this.#isDisabled || next === undefined) {
      return;
    }

    event.preventDefault(); // Prevent page scroll
    this.#change({ [channel]: next }, true);
  };

  // After "pointerup" and "pointercancel" both, so a drag the browser takes
  // over, such as to scroll, still ends.
  #onLostPointerCapture = (event: PointerEvent) => {
    if (event.pointerId !== this.#dragPointerId) {
      return;
    }

    const start = this.#dragStart;
    const isChanged = start[this.#channel] !== this.#color[this.#channel];

    this.#dragPointerId = undefined;
    this.#setState('dragging', false);

    if (isChanged) {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  };

  #onPointerDown = (event: PointerEvent) => {
    const track = event.currentTarget as HTMLElement;

    // One drag at a time, so a second finger doesn't take over the first's.
    if (
      this.#isDisabled ||
      event.button !== 0 ||
      isDragging(track, this.#dragPointerId)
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

    track.setPointerCapture(event.pointerId);
    this.#moveTo(event, track);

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

    this.#change({ [this.#channel]: Number(input.value) }, true);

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

  // Changes the channel, kept in range, and reports "input" if that moved the
  // thumb, and "change" as well when `isCommitted`. A gray's hue moves the
  // thumb without changing `value`, so it's the channel that's compared.
  #change(changes: Partial<Color>, isCommitted: boolean) {
    const channel = this.#channel;
    const old = this.#color[channel];

    this.#color = withChanges(this.#color, changes);
    this.requestUpdate();

    if (this.#color[channel] === old) {
      return;
    }

    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));

    if (isCommitted) {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  }

  #moveTo(event: PointerEvent, track: HTMLElement) {
    const { left, width } = track.getBoundingClientRect();
    const x = clamp((event.clientX - left) / Math.max(width, 1), 0, 1);

    // The start is on the right in a right-to-left slider.
    const inline = this.#isRtl ? 1 - x : x;
    const channel = this.#channel;

    this.#change({ [channel]: Math.round(inline * maximums[channel]) }, false);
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
