import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { when } from 'lit/directives/when.js';
import LitElement from './library/lit-element.js';
import { ResizeObserver } from './library/browser-classes.js';
import slab from './library/version.js';
import afterReflection from './library/after-reflection.js';
import AriaForwarding from './library/aria-forwarding.js';
import browserValidationMessage from './library/browser-validation-message.js';
import isDragging from './library/is-dragging.js';
import isFormCheckingValidity from './library/is-form-checking-validity.js';
import isWebKit from './library/is-webkit.js';
import handleLabelClicks from './library/label-click.js';
import required from './library/required.js';
import StringsController, { signaturePadStrings } from './library/strings.js';
import {
  isInvalidCancelled,
  preventValidationBubble,
} from './library/validation-bubble.js';
import styles from './signature-pad.styles.js';

export interface SignaturePadPoint {
  x: number;
  y: number;
}

export type SignaturePadStroke = SignaturePadPoint[];

/**
 * A pad to sign with a mouse, a pen or a finger, with no visual styles. There's
 * no native element for it, so it draws on a `<canvas>` and is a form control
 * of its own.
 *
 * `value` is the drawing as a PNG data URL, "data:image/png;base64,…", or an
 * empty string while nothing's drawn, and that's what its form submits under
 * `name`. It's read-only, as a native file input's is. `strokes` is the drawing
 * as points instead, each stroke a list of `{ x, y }` in CSS pixels from the
 * pad's top left, for saving a signature and setting it again later, or for
 * an undo of your own. `toDataURL()` and `toBlob()` draw it in another format,
 * as a native canvas's do.
 *
 * Signing depends on the path the pointer takes, which WCAG exempts from
 * working with a keyboard alone. So give anyone who can't draw another way to
 * sign, such as a field to type their name in. The pad itself still takes
 * focus, as a `role=application` named by `label`, and its description says
 * whether it's signed, so a screenreader can tell, and so a form can focus it
 * when it's required and empty. Its Clear button, named by `clear-label`,
 * clears it.
 *
 * The ink is the pad's `color`, `--signature-pad-ink-width` wide, in pixels,
 * on a transparent background, and `value` is drawn the same way. Give the pad
 * a size, since the drawing fills it. Style the rest through its parts and
 * through `:state(disabled)`, `:state(drawing)`, `:state(empty)`,
 * `:state(error)`, `:state(readonly)` and `:state(required)`.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {string} [clear-label] - The Clear button's text and so its accessible name, which it stays when an icon is slotted into `clear-icon`. "Clear signature" in English when unset.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {string} [empty-label] - Read as its description while nothing's drawn. "Empty" in English when unset.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {boolean} [readonly=false] - Shows the drawing without letting the user change it, such as a signature already given. It's still focusable and submitted, and never invalid, as a native read-only input isn't. It has no Clear button.
 * @attr {boolean} [required=false] - Makes it invalid while it has no value, as `required` does a native control.
 * @attr {string} [signed-label] - Read as its description once something's drawn. "Signed" in English when unset.
 *
 * @slot {Element} [clear-icon] - An icon to show in the Clear button in place of its text, such as an SVG. The button is still named by its clear-label.
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart clear - The button that clears the drawing
 * @csspart description - Text about the pad, and its validity message when it has one
 * @csspart label - The label
 * @csspart pad - Where it's signed, which the drawing fills
 * @csspart validity-message - The validity message, which says why the value is invalid
 *
 * @cssprop [--signature-pad-ink-width=2px] - How wide the ink is, in pixels. Its color is the pad's color.
 *
 * @cssstate disabled - While it's disabled.
 * @cssstate drawing - While the user draws a stroke on it.
 * @cssstate empty - While it has no value.
 * @cssstate error - While it's invalid and its validity message shows, which is once its validity is reported, as when its form is submitted.
 * @cssstate readonly - While it's read-only.
 * @cssstate required - While it's required, for styles such as an asterisk.
 *
 * @fires {Event} change - When the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} input - As the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} invalid - When a check finds its value invalid, as a native control's does. Cancel it to leave the validity message unshown, after a blur, a submit or `reportValidity()`, and focus where it is.
 *
 * @readonly
 * @prop {HTMLFormElement | null} form - The form it belongs to, or `null`.
 *
 * @readonly
 * @prop {NodeList} labels - The `<label>` elements associated with it, as a native control's `labels`: each `<label for>` that names its `id`, and a `<label>` around it.
 *
 * @prop {SignaturePadStroke[]} strokes - The drawing, as a list of strokes, each a list of `{ x, y }` points in CSS pixels from the pad's top left. Set it to draw a signature saved earlier. It's a copy, so change it by setting it again.
 *
 * @readonly
 * @prop {string} validationMessage - What's wrong, as the validity message says it: the message given to `setCustomValidity()` or `setValidity()`, or else the browser's own. Empty while it's valid.
 *
 * @readonly
 * @prop {ValidityState} validity - Its `ValidityState`, as a native control's.
 *
 * @readonly
 * @prop {string} value - The drawing as a PNG data URL, "data:image/png;base64,…", or an empty string while nothing's drawn. It's what its form submits. It can't be set. Set `strokes` to draw a signature, or call `clear()`.
 *
 * @readonly
 * @prop {boolean} willValidate - Whether its validity is checked when its form submits. It isn't while it's disabled or read-only.
 *
 * @method checkValidity - Whether its value is valid. Dispatches "invalid" when it isn't, as a native control's does.
 * @returns boolean
 *
 * @method clear - Clears the drawing, as the Clear button does, but without dispatching "input" or "change", as setting a native control's value from code doesn't.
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
 * @method toBlob - The drawing as an image, as a native canvas's `toBlob()`: "image/png" unless `type` says otherwise, and `quality` from 0 to 1 for a lossy type such as "image/jpeg". It's at the screen's resolution, so it's sharp where it was drawn.
 * @param {BlobCallback} callback
 * @param {string} [type]
 * @param {number} [quality]
 *
 * @method toDataURL - The drawing as a data URL, as a native canvas's `toDataURL()`: "image/png" unless `type` says otherwise, and `quality` from 0 to 1 for a lossy type such as "image/jpeg". It's at the screen's resolution, so it's sharp where it was drawn.
 * @param {string} [type]
 * @param {number} [quality]
 * @returns string
 */
export default class SignaturePad extends LitElement {
  static formAssociated = true;

  @property({ reflect: true })
  @required
  label?: string;

  /**
   * The Clear button's text and so its accessible name, which it stays when an
   * icon is slotted into `clear-icon`. "Clear signature" in English when unset.
   */
  @property({ attribute: 'clear-label', reflect: true })
  clearLabel?: string;

  @property({ reflect: true, type: Boolean })
  disabled = false;

  /**
   * Read as its description while nothing's drawn. "Empty" in English when
   * unset.
   */
  @property({ attribute: 'empty-label', reflect: true })
  emptyLabel?: string;

  @property({ attribute: 'hide-label', reflect: true, type: Boolean })
  hideLabel = false;

  @property({ reflect: true, useDefault: true })
  name = '';

  /**
   * Shows the drawing without letting the user change it, such as a signature
   * already given. It's still focusable and submitted, and never invalid, as a
   * native read-only input isn't. It has no Clear button.
   */
  @property({ reflect: true, type: Boolean })
  readonly = false;

  @property({ reflect: true, type: Boolean })
  required = false;

  /**
   * Read as its description once something's drawn. "Signed" in English when
   * unset.
   */
  @property({ attribute: 'signed-label', reflect: true })
  signedLabel?: string;

  /**
   * The drawing, as a list of strokes, each a list of `{ x, y }` points in CSS
   * pixels from the pad's top left. Set it to draw a signature saved earlier.
   * It's a copy, so change it by setting it again.
   *
   * @default []
   */
  @property({ attribute: false })
  get strokes(): SignaturePadStroke[] {
    return this.#strokes.map((stroke) => stroke.map((point) => ({ ...point })));
  }

  set strokes(strokes: SignaturePadStroke[]) {
    const old = this.strokes;

    this.#strokes = strokes
      .map((stroke) => stroke.map(({ x, y }) => ({ x, y })))
      .filter((stroke) => stroke.length > 0);

    this.#draw();
    this.requestUpdate('strokes', old);
  }

  @property({ attribute: 'custom-validity' })
  customValidity?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * The drawing as a PNG data URL, "data:image/png;base64,…", or an empty
   * string while nothing's drawn. It's what its form submits. It can't be set.
   * Set `strokes` to draw a signature, or call `clear()`.
   */
  get value(): string {
    // Before its first update there's no canvas to draw on.
    if (this.#isEmpty || !this.#canvasElementRef.value) {
      return '';
    }

    this.#dataUrl ??= this.toDataURL();

    return this.#dataUrl;
  }

  get form(): HTMLFormElement | null {
    return this.#internals.form;
  }

  get labels(): NodeList {
    return this.#internals.labels;
  }

  /**
   * What's wrong, as the validity message says it: the message given to
   * `setCustomValidity()` or `setValidity()`, or else the browser's own.
   * Empty while it's valid.
   */
  get validationMessage(): string {
    if (this.validity.valid) {
      return '';
    }

    if (this.validityMessage) {
      return this.validityMessage;
    }

    // The browser's own, or a space where the consumer set a validity without
    // a message.
    return this.#internals.validationMessage.trim();
  }

  get validity(): ValidityState {
    return this.#internals.validity;
  }

  get willValidate(): boolean {
    return this.#internals.willValidate;
  }

  checkValidity(): boolean {
    // So the "invalid" handler knows not to take focus. `checkValidity()`
    // reports nothing to the user, so nothing should move.
    this.isCheckingValidity = true;
    const isValid = this.#internals.checkValidity();
    this.isCheckingValidity = false;

    return isValid;
  }

  /**
   * Clears the drawing, as the Clear button does, but without dispatching
   * "input" or "change", as setting a native control's value from code
   * doesn't.
   */
  clear(): void {
    this.strokes = [];
  }

  // observed from then on, and again when it's moved.
  override connectedCallback() {
    super.connectedCallback();

    if (this.#canvasElementRef.value) {
      this.#resizeObserver.observe(this.#canvasElementRef.value);
    }
  }

  // pad changes size. It isn't rendered until the first update, so it's
  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#resizeObserver.disconnect();
  }

  // The canvas is sized to the pad, at the screen's resolution, whenever the
  override firstUpdated() {
    this.#draw();

    if (this.#canvasElementRef.value) {
      this.#resizeObserver.observe(this.#canvasElementRef.value);
    }
  }

  override focus(options?: FocusOptions) {
    this.#padElementRef.value?.focus(options);
  }

  formDisabledCallback(isDisabled: boolean): void {
    afterReflection(() => {
      this.isFormDisabled = isDisabled;
    });
  }

  formResetCallback(): void {
    this.clear();
    this.resetValidityFeedback();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    // It's only ever given the strokes `#updateFormValue()` set as its state,
    // as JSON, or nothing.
    this.strokes =
      typeof state === 'string'
        ? (JSON.parse(state) as SignaturePadStroke[])
        : [];
  }

  override render() {
    const clearLabel = this.clearLabel ?? this.#strings.value.signaturePadClear;

    const status = this.#isEmpty
      ? (this.emptyLabel ?? this.#strings.value.signaturePadEmpty)
      : (this.signedLabel ?? this.#strings.value.signaturePadSigned);

    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    //
    // The pad is an application because there's nothing else it can be: no
    // role says "draw here". It takes focus so a screenreader finds it and
    // hears whether it's signed, and so an invalid form can focus it.
    //
    // Safari's VoiceOver doesn't read an application's description, so in
    // WebKit what describes it is in its name as well.
    return html`<span id="label" part="label">
        <!-- The label -->
        ${this.label}
      </span>

      <div
        aria-describedby="status description"
        aria-disabled=${this.#isDisabled ? 'true' : 'false'}
        aria-invalid=${this.#isShowValidationFeedback ? 'true' : 'false'}
        aria-labelledby=${isWebKit() ? 'label status description' : 'label'}
        data-test="pad"
        part="pad"
        role="application"
        tabindex=${this.#isDisabled ? '-1' : '0'}
        @blur=${this.#onBlur}
        @lostpointercapture=${this.#onLostPointerCapture}
        @pointerdown=${this.#onPointerDown}
        @pointermove=${this.#onPointerMove}
        @touchstart=${this.#onTouchStart}
        ${ref(this.#padElementRef)}
      >
        <!-- Where it's signed, which the drawing fills -->
        <canvas
          aria-hidden="true"
          style="block-size: 100%; display: block; inline-size: 100%; inset: 0; position: absolute"
          ${ref(this.#canvasElementRef)}
        ></canvas>
      </div>

      ${when(
        !this.readonly,
        () =>
          html`<button
            aria-describedby="label"
            aria-label=${clearLabel}
            data-test="clear"
            part="clear"
            type="button"
            ?disabled=${this.#isDisabled || this.#isEmpty}
            @click=${this.#onClearClick}
          >
            <!-- The button that clears the drawing -->
            <slot name="clear-icon">
              <!--
                An icon to show in the Clear button in place of its text, such as an SVG. The button is still named by its clear-label.
                @type {Element}
              -->
              ${clearLabel}
            </slot>
          </button>`,
      )}

      <span hidden id="status">${status}</span>

      <div id="description" part="description">
        <!-- Text about the pad, and its validity message when it has one -->
        <slot name="description">
          <!-- @type {Element | string} -->
        </slot>

        ${when(
          this.#isShowValidationFeedback && this.validationMessage,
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
    const wasReported = this.hasReportedValidityOrSubmitted;

    this.#invalidEvent = undefined;

    const isValid = this.#internals.reportValidity();

    // Unless a consumer cancelled "invalid", as a native control's message
    // stays unshown when they do.
    this.hasReportedValidityOrSubmitted =
      this.#invalidEvent && isInvalidCancelled(this.#invalidEvent)
        ? wasReported
        : true;

    // So anything reading `validity.valid` renders again.
    this.requestUpdate();

    return isValid;
  }

  // So its form data and validity are current as soon as a property is set,
  // as a native control's are, rather than an update later.
  override requestUpdate(
    ...parameters: Parameters<LitElement['requestUpdate']>
  ) {
    super.requestUpdate(...parameters);

    // Its private fields aren't set until it's constructed, nor its
    // template rendered until its first update.
    if (this.hasUpdated) {
      this.#updateFormValue();
      this.#updateValidity();
    }
  }

  /**
   * Clears the validity feedback without changing `validity`.
   */
  resetValidityFeedback(): void {
    this.hasReportedValidityOrSubmitted = false;
  }

  setCustomValidity(message: string): void {
    this.validityMessage = message;

    if (message === '') {
      this.#hasCustomValidity = false;
      this.#updateValidity();

      return;
    }

    this.#internals.setValidity(
      {
        customError: true,
        valueMissing: this.#internals.validity.valueMissing,
      },
      ' ',
      this.#padElementRef.value,
    );
  }

  setValidity(flags?: ValidityStateFlags, message?: string): void {
    // From here on the consumer owns validity, so `required` stops setting it.
    this.#hasCustomValidity = true;
    this.validityMessage = message;

    this.#internals.setValidity(flags, ' ', this.#padElementRef.value);
  }

  /**
   * The drawing as an image, as a native canvas's `toBlob()`: "image/png"
   * unless `type` says otherwise, and `quality` from 0 to 1 for a lossy type
   * such as "image/jpeg". It's at the screen's resolution, so it's sharp
   * where it was drawn.
   */
  toBlob(callback: BlobCallback, type?: string, quality?: number): void {
    this.#canvas.toBlob(callback, type, quality);
  }

  /**
   * The drawing as a data URL, as a native canvas's `toDataURL()`:
   * "image/png" unless `type` says otherwise, and `quality` from 0 to 1 for a
   * lossy type such as "image/jpeg". It's at the screen's resolution, so it's
   * sharp where it was drawn.
   */
  toDataURL(type?: string, quality?: number): string {
    return this.#canvas.toDataURL(type, quality);
  }

  // Untyped because `isFormDisabled` is private, and `PropertyValues<this>`
  // only knows public keys.
  override updated(changes: PropertyValues) {
    if (changes.has('disabled') || changes.has('isFormDisabled')) {
      this.#setState('disabled', this.#isDisabled);
    }

    if (changes.has('readonly')) {
      this.#setState('readonly', this.readonly);
    }

    if (changes.has('required')) {
      this.#setState('required', this.required);
    }

    this.#setState('empty', this.#isEmpty);
    this.#setState('error', this.#isShowValidationFeedback);
    this.#updateValidity();
    this.#updateFormValue();
  }

  override willUpdate(changes: PropertyValues) {
    // `custom-validity` is `setCustomValidity()` from markup. Its message shows
    // at once, rather than once validity is reported, since it's an error the
    // page already knows about, such as one from a server.
    if (changes.has('customValidity')) {
      this.setCustomValidity(this.customValidity ?? '');

      if (this.customValidity) {
        this.hasReportedValidityOrSubmitted = true;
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

    // On the host because the host is what's form-associated, which is also
    // why a consumer could remove this listener. Nothing better is available.
    this.addEventListener('invalid', (event) => {
      preventValidationBubble(event);
      this.#invalidEvent = event;

      // Focus belongs to the user here unless the form was submitted, or
      // `reportValidity()` was called by something other than a blur.
      if (
        this.isCheckingValidity ||
        this.isBlurring ||
        isFormCheckingValidity(this.form)
      ) {
        return;
      }

      const wasReported = this.hasReportedValidityOrSubmitted;

      // The message shows now, so it's there once the control updates. Focus
      // waits for the event's other listeners, and a consumer who cancels it
      // keeps the message unshown and focus where it is, as with a native
      // control.
      this.hasReportedValidityOrSubmitted = true;

      queueMicrotask(() => {
        if (isInvalidCancelled(event)) {
          this.hasReportedValidityOrSubmitted = wasReported;

          return;
        }

        // The browser ignores this when another control is the first invalid
        // one.
        if (this.form?.querySelector(':invalid') === this) {
          this.focus();
        }
      });
    });
  }

  @state()
  private hasReportedValidityOrSubmitted = false;

  @state()
  private isBlurring = false;

  @state()
  private isCheckingValidity = false;

  @state()
  private isFormDisabled = false;

  @state()
  private validityMessage?: string;

  // A consumer's `aria-*`, and Tooltip's, Popover's and Menu's, on the host.
  // It does its work through the host's lifecycle, so nothing calls it.
  // eslint-disable-next-line no-unused-private-class-members
  #ariaForwarding = new AriaForwarding(this, {
    target: () => this.#padElementRef.value,
  });

  #canvasElementRef = createRef<HTMLCanvasElement>();

  // `value`, kept from when it was last drawn until the drawing changes,
  // since encoding a PNG isn't free.
  #dataUrl?: string;

  #hasCustomValidity = false;

  #internals: ElementInternals;

  #invalidEvent?: Event;

  #padElementRef = createRef<HTMLDivElement>();

  #resizeObserver = new ResizeObserver(() => {
    this.#draw();
    this.#updateFormValue();
  });

  // The pad's size when it was last shown, in CSS pixels.
  #size?: { height: number; width: number };

  #strings = new StringsController(this, signaturePadStrings);

  // The stroke being drawn, which is also the last of `#strokes`.
  #stroke?: SignaturePadStroke;

  // The pointer drawing it, so another finger, or a palm, doesn't draw too.
  #strokePointerId?: number;

  #strokes: SignaturePadStroke[] = [];

  // Before the first update there's no canvas in the shadow root, so a
  // detached one stands in, which reads back as an empty image.
  get #canvas(): HTMLCanvasElement {
    return this.#canvasElementRef.value ?? document.createElement('canvas');
  }

  get #isDisabled() {
    return this.disabled || this.isFormDisabled;
  }

  get #isEmpty() {
    return this.#strokes.length === 0;
  }

  get #isShowValidationFeedback() {
    return (
      !this.#isDisabled &&
      !this.validity.valid &&
      this.hasReportedValidityOrSubmitted
    );
  }

  #onBlur = () => {
    this.isBlurring = true;
    this.reportValidity();
    this.isBlurring = false;
  };

  #onClearClick = () => {
    this.clear();

    // The button is disabled once there's nothing to clear, which would leave
    // focus nowhere, so it goes to the pad, where the user signs again.
    this.focus();

    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };

  // After "pointerup" and "pointercancel" both, so a stroke the browser takes
  // over still ends.
  #onLostPointerCapture = (event: PointerEvent) => {
    if (event.pointerId !== this.#strokePointerId) {
      return;
    }

    this.#stroke = undefined;
    this.#strokePointerId = undefined;
    this.#setState('drawing', false);
    this.requestUpdate();

    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };

  #onPointerDown = (event: PointerEvent) => {
    const pad = event.currentTarget as HTMLElement;

    if (
      this.#isDisabled ||
      this.readonly ||
      event.button !== 0 ||
      isDragging(pad, this.#strokePointerId)
    ) {
      return;
    }

    // The pad isn't focused here, but by the browser, as a pointer focuses
    // any focusable element. Focused from code, it would show a focus ring
    // for a click.
    pad.setPointerCapture(event.pointerId);

    this.#stroke = [this.#pointOf(event, pad)];
    this.#strokePointerId = event.pointerId;
    this.#strokes = [...this.#strokes, this.#stroke];
    this.#setState('drawing', true);
    this.#draw();
  };

  #onPointerMove = (event: PointerEvent) => {
    const pad = event.currentTarget as HTMLElement;
    const stroke = this.#stroke;

    if (!stroke || event.pointerId !== this.#strokePointerId) {
      return;
    }

    // A fast stroke can move further between frames than one event says, and
    // the browser keeps the points between, where it can. Safari before 18.2
    // doesn't.
    /* v8 ignore next */
    const events = event.getCoalescedEvents?.().length
      ? event.getCoalescedEvents()
      : [event];

    for (const each of events) {
      stroke.push(this.#pointOf(each, pad));
    }

    this.#draw();
  };

  // Safari on iOS can still scroll the page while the pad is drawn on,
  // despite `touch-action: none`. A touch whose "touchstart" is canceled never
  // scrolls, and canceling it leaves pointer events alone, so drawing still
  // works.
  #onTouchStart = (event: TouchEvent) => {
    if (!this.#isDisabled && !this.readonly) {
      event.preventDefault();
    }
  };

  // Draws every stroke again, at the canvas's size, which follows the pad's.
  // Each stroke is a curve through the midpoints between its points, which
  // smooths the corners a pointer's samples leave, and a dot when it's a tap.
  #draw() {
    const canvas = this.#canvasElementRef.value;

    // Before its first update, which draws it.
    if (!canvas) {
      return;
    }

    // It has no size while it's hidden, such as in a Wizard's earlier step, and
    // is still submitted. So it's drawn at the size it last had.
    if (canvas.clientWidth > 0 && canvas.clientHeight > 0) {
      this.#size = { height: canvas.clientHeight, width: canvas.clientWidth };
    }

    const context = canvas.getContext('2d');
    const scale = globalThis.devicePixelRatio;
    const style = getComputedStyle(canvas);

    const inkWidth = Number.parseFloat(
      style.getPropertyValue('--signature-pad-ink-width'),
    );

    const size = this.#size ?? this.#sizeOfStrokes(inkWidth);
    const width = Math.round(size.width * scale);
    const height = Math.round(size.height * scale);

    this.#dataUrl = undefined;

    // Setting a canvas's size clears it, even to the size it already is.
    canvas.width = width;
    canvas.height = height;

    // Only when the browser is out of memory for canvases.
    /* v8 ignore next 3 */
    if (!context) {
      return;
    }

    context.scale(scale, scale);
    context.fillStyle = style.color;
    context.strokeStyle = style.color;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = inkWidth;

    for (const stroke of this.#strokes) {
      const [first, ...rest] = stroke as [
        SignaturePadPoint,
        ...SignaturePadPoint[],
      ];

      const path = new Path2D();

      if (rest.length === 0) {
        path.arc(first.x, first.y, inkWidth / 2, 0, Math.PI * 2);
        context.fill(path);
        continue;
      }

      path.moveTo(first.x, first.y);

      let previous = first;

      for (const point of rest) {
        path.quadraticCurveTo(
          previous.x,
          previous.y,
          (previous.x + point.x) / 2,
          (previous.y + point.y) / 2,
        );

        previous = point;
      }

      path.lineTo(previous.x, previous.y);
      context.stroke(path);
    }
  }

  // Rounded to hundredths of a pixel, which is finer than any screen, so
  // `strokes` stays small as JSON.
  #pointOf(event: PointerEvent, pad: HTMLElement): SignaturePadPoint {
    const { left, top } = pad.getBoundingClientRect();

    return {
      x: Math.round((event.clientX - left) * 100) / 100,
      y: Math.round((event.clientY - top) * 100) / 100,
    };
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // The size that fits the drawing, for a pad that hasn't been shown yet, such
  // as one restored in a step the user hasn't come back to. Half of the ink is
  // outside each point.
  #sizeOfStrokes(inkWidth: number) {
    const points = this.#strokes.flat();

    return {
      height: Math.max(0, ...points.map(({ y }) => y)) + inkWidth / 2,
      width: Math.max(0, ...points.map(({ x }) => x)) + inkWidth / 2,
    };
  }

  // Nothing calls it while a stroke is drawn, since encoding a PNG on every
  // move of the pointer would slow it. The stroke's end updates it.
  #updateFormValue() {
    const isSubmittable = this.name !== '' && !this.#isDisabled;

    this.#internals.setFormValue(
      isSubmittable && !this.#isEmpty ? this.value : null,
      JSON.stringify(this.#strokes),
    );
  }

  #updateValidity() {
    // The consumer owns validity once they've set it themselves.
    if (this.#hasCustomValidity) {
      return;
    }

    if (this.required && !this.readonly && this.#isEmpty) {
      this.#internals.setValidity(
        { customError: Boolean(this.validityMessage), valueMissing: true },
        browserValidationMessage('fill'),
        this.#padElementRef.value,
      );

      return;
    }

    // A message from `setCustomValidity()` keeps it invalid, or the next update
    // would clear it.
    if (this.validityMessage) {
      this.#internals.setValidity(
        { customError: true },
        ' ',
        this.#padElementRef.value,
      );

      return;
    }

    this.#internals.setValidity({});
  }
}
