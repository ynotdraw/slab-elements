import {
  html,
  isServer,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { createRef, ref } from 'lit/directives/ref.js';
import { property, state } from 'lit/decorators.js';
import { when } from 'lit/directives/when.js';
import LitElement from './library/lit-element.js';
import { onServer } from './library/server-only.js';
import slab from './library/version.js';
import AriaForwarding from './library/aria-forwarding.js';
import browserValidationMessage from './library/browser-validation-message.js';
import handleLabelClicks from './library/label-click.js';
import isFormCheckingValidity from './library/is-form-checking-validity.js';
import {
  dayInMilliseconds,
  formatWeek,
  maxYear,
  numberToWeek,
  parseWeek,
  stepNeighbors,
  weekOf,
  weeksInYear,
  weekStart,
  weekToNumber,
  type Week,
} from './library/month-week.js';
import StringsController, {
  langOf,
  weekFieldStrings,
} from './library/strings.js';
import {
  isInvalidCancelled,
  preventValidationBubble,
} from './library/validation-bubble.js';
import required from './library/required.js';
import styles from './week-field.styles.js';
import afterReflection from './library/after-reflection.js';
import submitForm from './library/submit-form.js';

/**
 * A week field with no visual styles, for a week of a year, such as a
 * timesheet's or a sprint's. It's what a native `<input type="week">` is,
 * with the same value, attributes and validity, in every browser. Desktop
 * Firefox and Safari show that input as a plain text box, so this is made of
 * controls every browser has: a native number input for the year, and a
 * native `<select>` of that year's weeks, each with the days it runs, such as
 * "Week 52, Dec 21 – 27", in the reader's language.
 *
 * The value is a native week input's: a "yyyy-Www" string, such as
 * "2026-W52", or an empty one. Weeks are ISO 8601 weeks, which start on a
 * Monday, and a year's first week is the one with its first Thursday, so a
 * year has 52 or 53 of them. The value is empty until both the year and the
 * week are filled in. While only one is, or the year isn't one, or the year
 * has no week 53, it's `badInput`, as a native input is with part of a week
 * typed.
 *
 * The group is named by `label`, and each control by it and its own label, so
 * a screenreader reads "Timesheet Year" and "Timesheet Week". The host
 * delegates focus, so clicking anywhere on it, or a `<label for>` pointing at
 * it, focuses the year.
 *
 * `required`, `min`, `max` and `step` mean what they mean on a native week
 * input, and so do `valueMissing`, `rangeUnderflow`, `rangeOverflow`,
 * `stepMismatch` and `badInput`. `step` is in weeks and counts from `min`, or
 * from the first week of 1970, as the native input's does. The validity
 * messages for a range or a step say which weeks are allowed, in English
 * unless strings for another language are registered.
 *
 * Style it through its parts and through `:state(disabled)`, `:state(error)`,
 * `:state(readonly)` and `:state(required)`. Each control is `::part(input)`
 * as well as `::part(year)` or `::part(week)`, and each of their labels
 * `::part(input-label)` as well as `::part(year-label)` or
 * `::part(week-label)`, so both can be styled at once.
 *
 * @attr {string} label - Names the group. Each control is named by it and its own label.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [max] - The latest week allowed, as "yyyy-Www".
 * @attr {string} [min] - The earliest week allowed, as "yyyy-Www". Also where `step` counts from.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {boolean} [readonly=false] - Lets the user select the value but not change it, as `readonly` does a native input. The value is still submitted.
 * @attr {boolean} [required=false] - Makes it invalid while it has no value, as `required` does a native control.
 * @attr {string} [step] - In weeks, or "any". Counted from `min` when there is one, and from the first week of 1970 when there isn't.
 * @attr {string} [value=''] - A "yyyy-Www" string. Like a native input, the attribute is the default value and the property is the current one, so the attribute doesn't change as the field is edited.
 * @attr {string} [week-label] - The week select's label, read after `label`. "Week" in English when unset.
 * @attr {string} [year-label] - The year input's label, read after `label`. "Year" in English when unset.
 *
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart container - The label, the controls and the description
 * @csspart description - Text about the field, and its validity message when it has one
 * @csspart field - A control and its label
 * @csspart fields - Both controls and their labels
 * @csspart input - The year input and the week select
 * @csspart input-label - The year input's label and the week select's
 * @csspart label - The label
 * @csspart validity-message - The validity message, which says why the value is invalid
 * @csspart week - The week select
 * @csspart week-field - The week select and its label
 * @csspart week-label - The week select's label
 * @csspart year - The year input
 * @csspart year-field - The year input and its label
 * @csspart year-label - The year input's label
 *
 * @cssstate disabled - While it's disabled.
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
 * @readonly
 * @prop {string} validationMessage - What's wrong, as the validity message says it: the message given to `setCustomValidity()` or `setValidity()`, or else its own. Empty while it's valid.
 *
 * @readonly
 * @prop {ValidityState} validity - Its `ValidityState`, as a native control's.
 *
 * @prop {Date | null} valueAsDate - `value` as a `Date` at midnight UTC on the Monday the week starts, or `null` when empty, as on a native week input.
 * @prop {number} valueAsNumber - `value` as the milliseconds from 1970 to midnight UTC on the Monday the week starts, or `NaN` when empty, as on a native week input.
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
 * @method stepDown - Steps `value` back by `step` times `count` weeks, as a native week input's `stepDown()` does: kept to `min` and snapped to a step. Like a native input's, it dispatches no events, and throws when `step` is "any".
 * @param {number} [count]
 *
 * @method stepUp - Steps `value` on by `step` times `count` weeks, as a native week input's `stepUp()` does: kept to `max` and snapped to a step. Like a native input's, it dispatches no events, and throws when `step` is "any".
 * @param {number} [count]
 */
export default class WeekField extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  /**
   * Names the group. Each control is named by it and its own label.
   */
  @property({ reflect: true })
  @required
  label?: string;

  @property({ reflect: true, type: Boolean })
  disabled = false;

  @property({ attribute: 'hide-label', reflect: true, type: Boolean })
  hideLabel = false;

  /**
   * The latest week allowed, as "yyyy-Www".
   */
  @property({ reflect: true })
  max?: string;

  /**
   * The earliest week allowed, as "yyyy-Www". Also where `step` counts from.
   */
  @property({ reflect: true })
  min?: string;

  @property({ reflect: true, useDefault: true })
  name = '';

  @property({ reflect: true, type: Boolean })
  readonly = false;

  @property({ reflect: true, type: Boolean })
  required = false;

  /**
   * In weeks, or "any". Counted from `min` when there is one, and from the
   * first week of 1970 when there isn't.
   */
  // A string rather than a number because "any" is one of its values.
  @property({ reflect: true })
  step?: string;

  /**
   * A "yyyy-Www" string. Like a native input, the attribute is the default
   * value and the property is the current one, so the attribute doesn't
   * change as the field is edited.
   */
  @property()
  value = '';

  /**
   * The week select's label, read after `label`. "Week" in English when
   * unset.
   */
  @property({ attribute: 'week-label', reflect: true })
  weekLabel?: string;

  /**
   * The year input's label, read after `label`. "Year" in English when unset.
   */
  @property({ attribute: 'year-label', reflect: true })
  yearLabel?: string;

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

  get form(): HTMLFormElement | null {
    return this.#internals.form;
  }

  get labels(): NodeList {
    return this.#internals.labels;
  }

  /**
   * What's wrong, as the validity message says it: the message given to
   * `setCustomValidity()` or `setValidity()`, or else its own. Empty while
   * it's valid.
   */
  get validationMessage(): string {
    if (this.validity.valid) {
      return '';
    }

    if (this.validityMessage) {
      return this.validityMessage;
    }

    // Its own, or a space where the consumer set a validity without a
    // message.
    return this.#internals.validationMessage.trim();
  }

  get validity(): ValidityState {
    return this.#internals.validity;
  }

  get willValidate(): boolean {
    return this.#internals.willValidate;
  }

  /**
   * `value` as a `Date` at midnight UTC on the Monday the week starts, or
   * `null` when empty, as on a native week input.
   *
   * @default null
   */
  get valueAsDate(): Date | null {
    const week = parseWeek(this.value);

    return week ? new Date(weekStart(week)) : null;
  }

  set valueAsDate(date: Date | null) {
    this.valueAsNumber = date === null ? NaN : date.getTime();
  }

  /**
   * `value` as the milliseconds from 1970 to midnight UTC on the Monday the
   * week starts, or `NaN` when empty, as on a native week input.
   *
   * @default NaN
   */
  get valueAsNumber(): number {
    const week = parseWeek(this.value);

    return week ? weekStart(week) : NaN;
  }

  set valueAsNumber(value: number) {
    const week = Number.isFinite(value) ? weekOf(value) : undefined;

    this.value = week ? formatWeek(week) : '';
  }

  checkValidity(): boolean {
    this.isCheckingValidity = true;
    const isValid = this.#internals.checkValidity();
    this.isCheckingValidity = false;

    return isValid;
  }

  override focus(options?: FocusOptions) {
    this.#yearElementRef.value?.focus(options);
  }

  formDisabledCallback(isDisabled: boolean): void {
    afterReflection(() => {
      this.isFormDisabled = isDisabled;
    });
  }

  formResetCallback(): void {
    this.value = this.getAttribute('value') ?? '';

    // Written even when the value hasn't changed, so a year or a week that's
    // filled in without the other is cleared, as a reset clears a native
    // input.
    this.#writeControls();
    this.resetValidityFeedback();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    this.value = typeof state === 'string' ? state : '';
  }

  override render() {
    const isInvalid = this.#isShowValidationFeedback ? 'true' : 'false';
    const strings = this.#strings.value;
    const year = this.yearChoice;

    const range = new Intl.DateTimeFormat(this.#locale, {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });

    // Every week a year can have, and their days once there's a year. Week 53
    // is hidden in a year without one, rather than removed or disabled, so a
    // value with a week 53 can be chosen before its year's weeks render, and
    // stays chosen when the year changes to one without it, as the browser
    // would otherwise choose another for it. Chosen in a year without one,
    // it's `badInput`.
    const weeks = Array.from({ length: 53 }, (_, index) => index + 1);
    const lastWeek = year === undefined ? 53 : weeksInYear(year);

    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    //
    // The year comes first, since the weeks and their days depend on it.
    return html`<div
      aria-labelledby="label"
      part="container"
      role="group"
      @focusin=${this.#onFocusin}
      ${ref(this.#containerElementRef)}
    >
      <!-- The label, the controls and the description -->
      <div id="label" part="label">
        <!-- The label -->
        ${this.label}
      </div>

      <div part="fields">
        <!--
          Both controls and their labels
          @part field - A control and its label
          @part input - The year input and the week select
          @part input-label - The year input's label and the week select's
          @part week - The week select
          @part week-field - The week select and its label
          @part week-label - The week select's label
          @part year - The year input
          @part year-field - The year input and its label
          @part year-label - The year input's label
        -->
        <div part="field year-field">
          <!-- The year input and its label -->
          <label for="year" id="year-label" part="input-label year-label">
            <!-- The year input's label -->
            ${this.yearLabel ?? strings.weekFieldYear}
          </label>

          <input
            aria-describedby="description"
            aria-invalid=${isInvalid}
            aria-labelledby="label year-label"
            data-test="year"
            id="year"
            inputmode="numeric"
            max=${maxYear}
            min="1"
            part="input year"
            step="1"
            type="number"
            value=${onServer(String(parseWeek(this.value)?.year ?? ''))}
            ?disabled=${this.#isDisabled}
            ?readonly=${this.readonly}
            @blur=${this.#onControlBlur}
            @change=${this.#onControlChange}
            @input=${this.#onControlInput}
            @keydown=${this.#onYearKeydown}
            ${ref(this.#yearElementRef)}
          />
        </div>

        <div part="field week-field">
          <!-- The week select and its label -->
          <label for="week" id="week-label" part="input-label week-label">
            <!-- The week select's label -->
            ${this.weekLabel ?? strings.weekFieldWeek}
          </label>

          <select
            aria-describedby="description"
            aria-invalid=${isInvalid}
            aria-labelledby="label week-label"
            aria-readonly=${this.readonly ? 'true' : 'false'}
            data-test="week"
            id="week"
            part="input week"
            ?disabled=${this.#isDisabled}
            @blur=${this.#onControlBlur}
            @change=${this.#onControlChange}
            @input=${this.#onControlInput}
            ${ref(this.#weekElementRef)}
          >
            <option
              value=""
              ?disabled=${this.readonly && this.weekChoice !== ''}
            ></option>
            ${weeks.map((number) => {
              const start =
                year === undefined ? 0 : weekStart({ week: number, year });

              const end = start + 6 * dayInMilliseconds;

              // Its days, unless there's no year, or the year hasn't the
              // week, or a `Date` can't reach it, as past September 275760.
              const isDated =
                year !== undefined &&
                number <= lastWeek &&
                Number.isFinite(new Date(end).getTime());

              return html`<option
                value=${number}
                ?selected=${onServer(parseWeek(this.value)?.week === number)}
                ?disabled=${this.readonly && this.weekChoice !== String(number)}
                ?hidden=${number > lastWeek}
              >
                ${strings.weekFieldOption(
                  number,
                  isDated ? range.formatRange(start, end) : undefined,
                )}
              </option>`;
            })}
          </select>
        </div>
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
      </div>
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
      this.#yearElementRef.value,
    );
  }

  setValidity(flags?: ValidityStateFlags, message?: string): void {
    // From here on the consumer owns validity, so its own stops being
    // worked out.
    this.#hasCustomValidity = true;
    this.validityMessage = message;

    this.#internals.setValidity(flags, ' ', this.#yearElementRef.value);
  }

  /**
   * Steps `value` back by `step` times `count` weeks, as a native week
   * input's `stepDown()` does: kept to `min` and snapped to a step. Like a
   * native input's, it dispatches no events, and throws when `step` is "any".
   */
  stepDown(count?: number): void {
    this.#step('stepDown', count);
  }

  /**
   * Steps `value` on by `step` times `count` weeks, as a native week input's
   * `stepUp()` does: kept to `max` and snapped to a step. Like a native
   * input's, it dispatches no events, and throws when `step` is "any".
   */
  stepUp(count?: number): void {
    this.#step('stepUp', count);
  }

  // Untyped because `isFormDisabled` is private, and `PropertyValues<this>`
  // only knows public keys.
  override updated(changes: PropertyValues) {
    this.#writeValue();

    if (changes.has('disabled') || changes.has('isFormDisabled')) {
      this.#setState('disabled', this.#isDisabled);
    }

    if (changes.has('readonly')) {
      this.#setState('readonly', this.readonly);
    }

    if (changes.has('required')) {
      this.#setState('required', this.required);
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
        // one. Otherwise it's the control still to fill in that's focused.
        if (this.form?.querySelector(':invalid') === this) {
          this.#invalidControl?.focus();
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

  // The week that's chosen in the select, as a string, which may be one
  // without a year and so not in `value`. While it's read-only, it's the only
  // one that isn't disabled.
  @state()
  private weekChoice = '';

  // The year that's typed, which may be one without a week and so not in
  // `value`. It decides which weeks there are, and which days each runs.
  @state()
  private yearChoice?: number;

  // A consumer's `aria-*`, and Tooltip's, Popover's and Menu's, on the host.
  // It does its work through the host's lifecycle, so nothing calls it.
  // eslint-disable-next-line no-unused-private-class-members
  #ariaForwarding = new AriaForwarding(this, {
    target: () => this.#containerElementRef.value,
  });

  #containerElementRef = createRef<HTMLDivElement>();

  #hasCustomValidity = false;

  #internals: ElementInternals;

  #invalidEvent?: Event;

  #strings = new StringsController(this, weekFieldStrings);

  // What the value was when focus came into the field, or when "change" was
  // last dispatched, so "change" is only dispatched when it's different.
  #valueAtChange = '';

  #weekElementRef = createRef<HTMLSelectElement>();

  #yearElementRef = createRef<HTMLInputElement>();

  // The week select when a year is filled in and a week isn't, or the year
  // input otherwise, since it's first.
  get #invalidControl() {
    const { isYearTyped, week, year } = this.#readControls();

    return week === undefined && year !== undefined && isYearTyped
      ? this.#weekElementRef.value
      : this.#yearElementRef.value;
  }

  get #isDisabled() {
    return this.disabled || this.isFormDisabled;
  }

  get #isShowValidationFeedback() {
    return (
      !this.#isDisabled &&
      !this.validity.valid &&
      this.hasReportedValidityOrSubmitted
    );
  }

  // For Intl, in the language of the nearest `lang`, or the browser's.
  get #locale() {
    return langOf(this) || undefined;
  }

  // A week as the validity messages say it, such as "week 52 of 2026".
  #describe(week: Week) {
    return this.#strings.value.weekFieldValue(week.week, week.year);
  }

  // Its validity message, given what's wrong with it, most pressing first.
  #message({
    badInput,
    rangeOverflow,
    rangeUnderflow,
  }: Pick<ValidityState, 'badInput' | 'rangeOverflow' | 'rangeUnderflow'>) {
    const strings = this.#strings.value;
    const min = parseWeek(this.min);
    const max = parseWeek(this.max);

    if (badInput) {
      return strings.weekFieldBadInput;
    }

    if (this.value === '') {
      return browserValidationMessage('fill');
    }

    if (rangeUnderflow && min) {
      return strings.weekFieldRangeUnderflow(this.#describe(min));
    }

    if (rangeOverflow && max) {
      return strings.weekFieldRangeOverflow(this.#describe(max));
    }

    // Otherwise it's a step mismatch, so it names the weeks either side of
    // it that the step allows, counted from where a native input counts them.
    const defaultValue = parseWeek(this.defaultValue);
    const base = min ?? defaultValue;

    const { lower, upper } = stepNeighbors(
      /* v8 ignore next */
      weekToNumber(parseWeek(this.value) ?? { week: 1, year: 1970 }),
      base ? weekToNumber(base) : 0,
      Number(this.step),
      max ? weekToNumber(max) : undefined,
    );

    const lowerWeek = numberToWeek(lower);
    const upperWeek = upper === undefined ? undefined : numberToWeek(upper);

    return strings.weekFieldStepMismatch(
      /* v8 ignore next */
      lowerWeek ? this.#describe(lowerWeek) : '',
      upperWeek ? this.#describe(upperWeek) : undefined,
    );
  }

  #onControlBlur(event: FocusEvent) {
    // Moving from one control to the other is still inside the field, so
    // it's only reported once focus leaves both, the way a single input's
    // would be.
    if (
      event.relatedTarget === this.#weekElementRef.value ||
      event.relatedTarget === this.#yearElementRef.value
    ) {
      return;
    }

    this.isBlurring = true;
    this.reportValidity();
    this.isBlurring = false;
  }

  // The analyzer's `add-events` plugin can't see events dispatched by a
  // native control inside a component, and reads their names from the source.
  // So each is dispatched by name from the host instead, and only when the
  // value changes, as a native week input's are. A week chosen without a
  // year isn't a change.
  //
  // "change" doesn't compose and never leaves the shadow root, so there's
  // nothing to stop.
  #onControlChange() {
    if (this.value !== this.#valueAtChange) {
      this.#valueAtChange = this.value;

      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  }

  // "input" composes, so the original is stopped or it would escape
  // alongside this one.
  #onControlInput(event: Event) {
    event.stopPropagation();

    const { value, week, year } = this.#readControls();
    const isChanged = value !== this.value;

    // The value first, since setting anything writes the value back into the
    // controls when they differ.
    this.value = value;
    this.weekChoice = week === undefined ? '' : String(week);
    this.yearChoice = year;

    // Setting it renders it and works out its validity again even when it
    // hasn't changed, as a year or a week filled in without the other
    // changes validity without changing the value.
    if (isChanged) {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    }
  }

  #onFocusin(event: FocusEvent) {
    if (
      event.relatedTarget !== this.#weekElementRef.value &&
      event.relatedTarget !== this.#yearElementRef.value
    ) {
      this.#valueAtChange = this.value;
    }
  }

  #onYearKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      submitForm(this.form);
    }
  }

  // What's in the controls: the week chosen, whether anything's typed for the
  // year, the year as a number when it's one in the native input's range, and
  // the value they make, which is empty unless the year has the week. A
  // number input's value is empty while what's typed isn't a number, so
  // that's `badInput` on it rather than an empty value.
  #readControls() {
    const select = this.#weekElementRef.value;
    const input = this.#yearElementRef.value;

    /* v8 ignore next 8 */
    if (!select || !input) {
      return {
        isYearTyped: false,
        value: '',
        week: undefined,
        year: undefined,
      };
    }

    const isYearTyped = input.value !== '' || input.validity.badInput;
    const isYear = input.value !== '' && input.validity.valid;
    const week = select.value ? Number(select.value) : undefined;
    const year = isYear ? Number(input.value) : undefined;

    const value =
      week === undefined || year === undefined
        ? ''
        : formatWeek({ week, year });

    return {
      isYearTyped,
      value: parseWeek(value) ? value : '',
      week,
      year,
    };
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // Steps the way a native week input does, by giving the work to a number
  // input that counts in weeks. Its `min`, `max` and `step` are the field's,
  // and its default value is the field's, which is where a step counts from
  // when there's no `min`, as it is on a week input.
  #step(method: 'stepDown' | 'stepUp', count?: number) {
    const input = this.#steps(this.value);

    input[method](count);

    const week = numberToWeek(input.valueAsNumber);

    this.value = week ? formatWeek(week) : '';
  }

  #steps(value: string) {
    const input = document.createElement('input');
    const min = parseWeek(this.min);
    const max = parseWeek(this.max);
    const defaultValue = parseWeek(this.defaultValue);
    const week = parseWeek(value);

    input.type = 'number';

    if (min) {
      input.min = String(weekToNumber(min));
    }

    if (max) {
      input.max = String(weekToNumber(max));
    }

    if (this.step !== undefined) {
      input.step = this.step;
    }

    if (defaultValue) {
      input.defaultValue = String(weekToNumber(defaultValue));
    }

    input.value = week ? String(weekToNumber(week)) : '';

    return input;
  }

  #updateFormValue() {
    const isSubmittable = !this.#isDisabled && this.name !== '';
    this.#internals.setFormValue(isSubmittable ? this.value : null);
  }

  // Worked out the way a native week input works it out. A number input
  // counting in weeks does the range and the step, so they're the platform's
  // rules rather than copies of them.
  #updateValidity() {
    // A server has no input to work out the steps with, and shows no message.
    /* v8 ignore next 3 */
    if (isServer) {
      return;
    }

    // The consumer owns validity once they've set it themselves.
    if (this.#hasCustomValidity) {
      return;
    }

    const { isYearTyped, value, week, year } = this.#readControls();

    // Only one of the two filled in, a year that isn't one, or a week the
    // year doesn't have.
    const badInput =
      (week !== undefined) !== isYearTyped ||
      (isYearTyped && year === undefined) ||
      (week !== undefined && value === '');

    // Only while it can be filled in, as on a native input.
    const valueMissing =
      this.required && this.value === '' && !this.#isDisabled && !this.readonly;

    const steps = this.#steps(this.value);
    const { rangeOverflow, rangeUnderflow, stepMismatch } = steps.validity;

    if (!badInput && !valueMissing && steps.validity.valid) {
      this.#internals.setValidity({});

      return;
    }

    this.#internals.setValidity(
      {
        badInput,
        rangeOverflow,
        rangeUnderflow,
        stepMismatch,
        valueMissing,
      },
      this.#message({ badInput, rangeOverflow, rangeUnderflow }),
      this.#invalidControl,
    );
  }

  // Puts the value into the controls.
  #writeControls() {
    const select = this.#weekElementRef.value;
    const input = this.#yearElementRef.value;
    const week = parseWeek(this.value);

    if (select && input) {
      // Both are written before the states that render them, each of which
      // updates it again.
      input.value = week ? String(week.year) : '';
      select.value = week ? String(week.week) : '';
      this.yearChoice = week?.year;
      this.weekChoice = select.value;
    }
  }

  #writeValue() {
    // A value that isn't a week becomes an empty string, as it does on a
    // native week input, rather than being held, and submitted.
    if (this.value !== '' && !parseWeek(this.value)) {
      this.value = '';
    }

    const { value } = this.#readControls();

    // Only when they differ, so a week chosen without a year stays chosen
    // while the value is empty.
    if (value !== this.value) {
      this.#writeControls();
    }
  }
}
