import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { createRef, ref } from 'lit/directives/ref.js';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { when } from 'lit/directives/when.js';
import LitElement from './library/lit-element.js';
import { onServer } from './library/server-only.js';
import slab from './library/version.js';
import AriaForwarding from './library/aria-forwarding.js';
import handleLabelClicks from './library/label-click.js';
import StringsController, { searchFieldStrings } from './library/strings.js';
import isFormCheckingValidity from './library/is-form-checking-validity.js';
import {
  isInvalidCancelled,
  preventValidationBubble,
} from './library/validation-bubble.js';
import required from './library/required.js';
import styles from './search-field.styles.js';
import afterReflection from './library/after-reflection.js';
import isComposing from './library/is-composing.js';
import submitForm from './library/submit-form.js';

/**
 * A search field with no visual styles, around a native search input, and a
 * button beside it that clears what's been typed.
 *
 * The input is `type="search"`, so screenreaders read it as a search box and
 * phones show a search key. The browser's own clear button, which only some
 * browsers draw, is hidden so there's one that works the same everywhere.
 * Slab's is only there while there's something to clear and the field can be
 * changed. It's left out of the tab order, as Escape does the same from the
 * input, so tabbing goes from the search straight to whatever's after it.
 * Clearing focuses the input again and dispatches "input" and "change", as
 * typing does.
 *
 * Escape clears the input in every browser, not only in those that do it
 * natively. When there's nothing to clear, Escape is left alone, so a dialog or
 * popover the field is in still closes on it.
 *
 * Put it in a `<search>` element, or a `<form role="search">`, to make a search
 * landmark. The landmark belongs around the whole search, not the field.
 *
 * The label and the input are both in the shadow root, so a plain `for`
 * reference names it without crossing out of one. The host delegates focus, so
 * clicking anywhere on it, or a `<label for>` pointing at it, focuses the
 * input.
 *
 * Validity is the native input's. `required`, `minlength`, `maxlength` and
 * `pattern` are passed through to it, and whatever it decides is mirrored onto
 * the host, so `valueMissing`, `tooShort` and `patternMismatch` all mean what
 * they mean on an `<input>`. Nothing is computed twice.
 *
 * Style it through its parts and through `:state(disabled)`, `:state(error)`,
 * `:state(empty)`, `:state(readonly)` and `:state(required)`. Where the label
 * sits relative to the input, and the button relative to it, is layout, so
 * it's left to the styles around it.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {HTMLInputElement['autocomplete']} [autocomplete] - What the browser may fill it with, as a native input's `autocomplete` says.
 * @attr {string} [clear-label] - The clear button's text and so its accessible name, which it stays when an icon is slotted into `clear-icon`. "Clear search" in English when unset.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {number} [maxlength] - The most characters the user can type, as a native input's `maxlength`.
 * @attr {number} [minlength] - The fewest characters a valid value has, as a native input's `minlength`.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {string} [pattern] - A regular expression a valid value matches, as a native input's `pattern`.
 * @attr {string} [placeholder] - Shown while it's empty, as a native input's `placeholder`. It's a hint, not a label.
 * @attr {boolean} [readonly=false] - Lets the user select the value but not change it, as `readonly` does a native input. The value is still submitted.
 * @attr {boolean} [required=false] - Makes it invalid while it has no value, as `required` does a native control.
 * @attr {string} [value=''] - Like a native input, the attribute is the default value and the property is the current one, so the attribute doesn't change as the field is typed into.
 *
 * @slot {Element} [clear-icon] - An icon to show in the clear button in place of its text, such as an SVG. The button is still named by its clear-label.
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart clear-button - The button that clears the input
 * @csspart control - The input and the button, together
 * @csspart description - Text about the field, and its validity message when it has one
 * @csspart input - The input
 * @csspart label - The label
 * @csspart validity-message - The validity message, which says why the value is invalid
 *
 * @cssstate disabled - While it's disabled.
 * @cssstate empty - While it has no value.
 * @cssstate error - While it's invalid and its validity message shows, which is once its validity is reported, as when its form is submitted.
 * @cssstate readonly - While it's read-only.
 * @cssstate required - While it's required, for styles such as an asterisk.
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
 * @readonly
 * @prop {NodeList} labels - The `<label>` elements associated with it, as a native control's `labels`: each `<label for>` that names its `id`, and a `<label>` around it.
 *
 * @prop {HTMLInputElement['selectionDirection']} selectionDirection - Which way the selection was made, "forward", "backward" or "none", as a native input's `selectionDirection` is.
 * @prop {number | null} selectionEnd - Where the selection ends, or where the caret is when nothing is selected, as a native input's `selectionEnd` is.
 * @prop {number | null} selectionStart - Where the selection starts, or where the caret is when nothing is selected, as a native input's `selectionStart` is.
 *
 * @readonly
 * @prop {string} validationMessage - What's wrong, as the validity message says it: the message given to `setCustomValidity()` or `setValidity()`, or else the browser's own. Empty while it's valid.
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
 * @method select - Selects its text, as a native input's `select()` does.
 *
 * @method setCustomValidity - Makes it invalid with a message of your own, or valid again with an empty one, as a native control's does.
 * @param {string} message
 *
 * @method setRangeText - Replaces part of its text, or the selection when `start` and `end` are left out, as a native input's `setRangeText()` does. `selectionMode` says what's selected afterward: "select", "start", "end" or "preserve", the default. Like a native input's, it dispatches no "input" or "change".
 * @param {string} replacement
 * @param {number} [start]
 * @param {number} [end]
 * @param {SelectionMode} [selectionMode]
 *
 * @method setSelectionRange - Selects part of its text, as a native input's `setSelectionRange()` does.
 * @param {number} start
 * @param {number} end
 * @param {'forward' | 'backward' | 'none'} [direction]
 *
 * @method setValidity - Sets its validity and message, as `ElementInternals.setValidity()` does, for checks of your own beyond `setCustomValidity()`.
 * @param {ValidityStateFlags} [flags]
 * @param {string} [message]
 */
export default class SearchField extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  @property({ reflect: true })
  @required
  label?: string;

  // The native input's own union rather than `string`, so a typo is caught at
  // the callsite the way it would be on an `<input>`.
  @property({ reflect: true })
  autocomplete?: HTMLInputElement['autocomplete'];

  /**
   * The clear button's text and so its accessible name, which it stays when
   * an icon is slotted into `clear-icon`. "Clear search" in English when
   * unset.
   */
  @property({ attribute: 'clear-label', reflect: true })
  clearLabel?: string;

  @property({ reflect: true, type: Boolean })
  disabled = false;

  @property({ attribute: 'hide-label', reflect: true, type: Boolean })
  hideLabel = false;

  @property({ reflect: true, type: Number })
  maxlength?: number;

  @property({ reflect: true, type: Number })
  minlength?: number;

  @property({ reflect: true, useDefault: true })
  name = '';

  @property({ reflect: true })
  pattern?: string;

  @property({ reflect: true })
  placeholder?: string;

  @property({ reflect: true, type: Boolean })
  readonly = false;

  @property({ reflect: true, type: Boolean })
  required = false;

  /**
   * Like a native input, the attribute is the default value and the property
   * is the current one, so the attribute doesn't change as the field is typed
   * into.
   */
  @property()
  value = '';

  /** @default '' */
  @property({ attribute: false })
  get defaultValue(): string {
    return this.getAttribute('value') ?? '';
  }

  set defaultValue(value: string) {
    this.setAttribute('value', value);
  }

  @property({ attribute: 'custom-validity' })
  customValidity?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * Which way the selection was made, "forward", "backward" or "none", as a
   * native input's `selectionDirection` is.
   *
   * @default 'none'
   */
  get selectionDirection(): HTMLInputElement['selectionDirection'] {
    return this.#selectionControl().selectionDirection;
  }

  set selectionDirection(value: HTMLInputElement['selectionDirection']) {
    this.#selectionControl().selectionDirection = value;
  }

  /**
   * Where the selection ends, or where the caret is when nothing is selected,
   * as a native input's `selectionEnd` is.
   *
   * @default 0
   */
  get selectionEnd(): number | null {
    return this.#selectionControl().selectionEnd;
  }

  set selectionEnd(value: number | null) {
    this.#selectionControl().selectionEnd = value;
  }

  /**
   * Where the selection starts, or where the caret is when nothing is selected,
   * as a native input's `selectionStart` is.
   *
   * @default 0
   */
  get selectionStart(): number | null {
    return this.#selectionControl().selectionStart;
  }

  set selectionStart(value: number | null) {
    this.#selectionControl().selectionStart = value;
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
    this.isCheckingValidity = true;
    const isValid = this.#internals.checkValidity();
    this.isCheckingValidity = false;

    return isValid;
  }

  override click() {
    this.#inputElementRef.value?.click();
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
    this.value = typeof state === 'string' ? state : '';
  }

  override render() {
    // On the button as well as in it, so it's still the button's name when
    // an icon is slotted in place of the text.
    const clearLabel = this.clearLabel ?? this.#strings.value.searchFieldClear;

    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    return html`<label for="input" part="label">
        <!-- The label -->
        ${this.label}
      </label>

      <div part="control">
        <!-- The input and the button, together -->
        <input
          aria-describedby="description"
          aria-invalid=${this.#isShowValidationFeedback ? 'true' : 'false'}
          data-test="input"
          id="input"
          maxlength=${ifDefined(this.maxlength)}
          minlength=${ifDefined(this.minlength)}
          part="input"
          pattern=${ifDefined(this.pattern)}
          placeholder=${ifDefined(this.placeholder)}
          type="search"
          value=${onServer(this.value)}
          ?disabled=${this.#isDisabled}
          ?readonly=${this.readonly}
          ?required=${this.required}
          @blur=${this.#onInputBlur}
          @change=${this.#onInputChangeOrInput}
          @input=${this.#onInputChangeOrInput}
          @keydown=${this.#onInputKeydown}
          ${ref(this.#inputElementRef)}
        />

        ${when(
          this.#isClearable,
          () =>
            html`<button
              aria-controls="input"
              aria-label=${clearLabel}
              data-test="clear-button"
              part="clear-button"
              tabindex="-1"
              type="button"
              @click=${this.#onClearButtonClick}
            >
              <!-- The button that clears the input -->
              <slot name="clear-icon">
                <!--
                  An icon to show in the clear button in place of its text, such as an SVG. The button is still named by its clear-label.
                  @type {Element}
                -->
                ${clearLabel}
              </slot>
            </button>`,
        )}
      </div>

      <div id="description" part="description">
        <!-- Text about the field, and its validity message when it has one -->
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
      this.#writeValue();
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

  select(): void {
    this.#inputElementRef.value?.select();
  }

  setCustomValidity(message: string): void {
    this.validityMessage = message;

    if (message === '') {
      this.#hasCustomValidity = false;
      this.#updateValidity();

      return;
    }

    this.#hasCustomValidity = true;

    this.#internals.setValidity(
      { customError: true },
      ' ',
      this.#inputElementRef.value,
    );
  }

  /**
   * Replaces part of its text, or the selection when `start` and `end` are
   * left out, as a native input's `setRangeText()` does. `selectionMode` says
   * what's selected afterward: "select", "start", "end" or "preserve", the
   * default. Like a native input's, it dispatches no "input" or "change".
   */
  setRangeText(
    replacement: string,
    start?: number,
    end?: number,
    selectionMode?: SelectionMode,
  ): void {
    const input = this.#selectionControl();

    // With only as many arguments as it was given, so it throws where a
    // native one would, such as for a `start` without an `end`.
    const parameters = [replacement, start, end, selectionMode].slice(
      0,
      arguments.length,
    ) as [string, number, number, SelectionMode?];

    input.setRangeText(...parameters);

    this.value = input.value;
  }

  setSelectionRange(
    start: number,
    end: number,
    direction?: 'forward' | 'backward' | 'none',
  ): void {
    this.#selectionControl().setSelectionRange(start, end, direction);
  }

  setValidity(flags?: ValidityStateFlags, message?: string): void {
    // From here on the consumer owns validity, so the native input's stops
    // being mirrored onto the host.
    this.#hasCustomValidity = true;
    this.validityMessage = message;

    this.#internals.setValidity(flags, ' ', this.#inputElementRef.value);
  }

  // only knows public keys.
  override updated(changes: PropertyValues) {
    const input = this.#inputElementRef.value;

    this.#writeValue();

    // Set here rather than in the template because the template binding is
    // checked against lit-analyzer's list of autocomplete tokens, which is
    // narrower than the platform's.
    //
    // `enterkeyhint` is set here for the same reason: it's not in
    // lit-analyzer's list of attributes. It's "search", so phones label their
    // Enter key as one. It's set as an attribute because not every browser has
    // the `enterKeyHint` property.
    if (input) {
      input.autocomplete = this.autocomplete ?? '';
      input.setAttribute('enterkeyhint', 'search');
    }

    if (changes.has('disabled') || changes.has('isFormDisabled')) {
      this.#setState('disabled', this.#isDisabled);
    }

    if (changes.has('readonly')) {
      this.#setState('readonly', this.readonly);
    }

    if (changes.has('required')) {
      this.#setState('required', this.required);
    }

    if (changes.has('value')) {
      this.#setState('empty', this.value === '');
    }

    this.#updateFormValue();
    this.#updateValidity();
    this.#setState('error', this.#isShowValidationFeedback);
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

  // Untyped because `isFormDisabled` is private, and `PropertyValues<this>`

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
    target: () => this.#inputElementRef.value,
  });

  #hasCustomValidity = false;

  #inputElementRef = createRef<HTMLInputElement>();

  #internals: ElementInternals;

  #invalidEvent?: Event;

  #strings = new StringsController(this, searchFieldStrings);

  get #isDisabled() {
    return this.disabled || this.isFormDisabled;
  }

  // Nothing to clear, or nothing that may be.
  get #isClearable() {
    return this.value !== '' && !this.#isDisabled && !this.readonly;
  }

  get #isShowValidationFeedback() {
    return (
      !this.#isDisabled &&
      !this.validity.valid &&
      this.hasReportedValidityOrSubmitted
    );
  }

  #clear() {
    this.value = '';

    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  #detachedInput() {
    const input = document.createElement('input');

    input.type = 'search';
    input.value = this.value;

    return input;
  }

  #onClearButtonClick() {
    this.#clear();

    // The button is gone once the value is, and focus would go with it.
    this.focus();
  }

  #onInputBlur() {
    this.isBlurring = true;
    this.reportValidity();
    this.isBlurring = false;
  }

  #onInputChangeOrInput(event: Event) {
    if (event.target instanceof HTMLInputElement) {
      this.value = event.target.value;
    }

    // The analyzer's `add-events` plugin can't see events dispatched by a
    // native control inside a component, and reads their names from the
    // source. So each is dispatched by name from the host instead.
    //
    // "input" composes, so the original is stopped first or it would escape
    // alongside this one. "change" doesn't compose and never leaves the shadow
    // root, so there's nothing to stop.
    if (event.type === 'input') {
      event.stopPropagation();

      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    }

    if (event.type === 'change') {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  }

  #onInputKeydown(event: KeyboardEvent) {
    // Enter, Escape and the arrows belong to an input method while it's
    // composing.
    if (isComposing(event)) {
      return;
    }

    if (event.key === 'Enter') {
      submitForm(this.form);
    }

    if (event.key === 'Escape' && this.#isClearable) {
      // So Chrome and Safari don't clear it a second time, natively, and so
      // nothing around the field, such as a dialog, closes on the same press.
      event.preventDefault();
      event.stopPropagation();

      this.#clear();
    }
  }

  // The input keeps the selection and throws where a native one does, since
  // it is one. Before the first render there's no input, so a detached one
  // stands in for it, with the same type and value.
  #selectionControl(): HTMLInputElement {
    return this.#inputElementRef.value ?? this.#detachedInput();
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  #updateFormValue() {
    const isSubmittable = !this.#isDisabled && this.name !== '';
    this.#internals.setFormValue(isSubmittable ? this.value : null);
  }

  // The native input is the one deciding. Reading its `validity` and copying
  // the flags across is all this does: no rule is reimplemented here, so
  // `minlength` and `pattern` behave the way they do on an `<input>`.
  #updateValidity() {
    // The consumer owns validity once they've set it themselves.
    if (this.#hasCustomValidity) {
      return;
    }

    const input = this.#inputElementRef.value;

    /* v8 ignore next 3 */
    if (!input) {
      return;
    }

    if (input.validity.valid) {
      this.#internals.setValidity({});

      return;
    }

    this.#internals.setValidity(
      {
        badInput: input.validity.badInput,
        patternMismatch: input.validity.patternMismatch,
        tooLong: input.validity.tooLong,
        tooShort: input.validity.tooShort,
        valueMissing: input.validity.valueMissing,
      },
      // A space in case the browser has no message, since one that's invalid
      // has to have one. File Drop's input can be invalid without one, but
      // this one isn't known to.
      /* v8 ignore next */
      input.validationMessage || ' ',
      input,
    );
  }

  #writeValue() {
    const input = this.#inputElementRef.value;

    // Set here rather than in the template, and only when it differs. Writing
    // the value back on every keystroke would clear the input's record of
    // having been edited by the user, which is what `minlength` and
    // `maxlength` key off: `tooShort` and `tooLong` apply to a value a person
    // typed, not one a script set.
    if (input && input.value !== this.value) {
      input.value = this.value;
    }
  }
}
