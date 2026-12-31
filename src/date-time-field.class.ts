import {
  html,
  LitElement,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { createRef, ref } from 'lit/directives/ref.js';
import { property, state } from 'lit/decorators.js';
import { guard } from 'lit/directives/guard.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { when } from 'lit/directives/when.js';
import slab from './library/version.js';
import AriaForwarding from './library/aria-forwarding.js';
import handleLabelClicks from './library/label-click.js';
import isFormCheckingValidity from './library/is-form-checking-validity.js';
import {
  isInvalidCancelled,
  preventValidationBubble,
} from './library/validation-bubble.js';
import required from './library/required.js';
import StringsController, {
  langOf,
  dateTimeFieldStrings,
} from './library/strings.js';
import styles from './date-time-field.styles.js';
import afterReflection from './library/after-reflection.js';
import submitForm from './library/submit-form.js';

// Above the class, because an element already on the page upgrades while the
// class is defined, and its fields read these.

const day = 86_400_000;

const minute = 60_000;

const wallClockFormatters = new Map<string, Intl.DateTimeFormat>();

const offsetFormatters = new Map<string, Intl.DateTimeFormat>();

// Throws a `RangeError` for a time zone the browser doesn't know, which is
// how one is found to be unknown.
function wallClockFormatter(timeZone: string) {
  let formatter = wallClockFormatters.get(timeZone);

  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      day: 'numeric',
      hour: 'numeric',
      hourCycle: 'h23',
      minute: 'numeric',
      month: 'numeric',
      second: 'numeric',
      timeZone,
      year: 'numeric',
    });

    wallClockFormatters.set(timeZone, formatter);
  }

  return formatter;
}

function isKnownTimeZone(timeZone: string) {
  try {
    wallClockFormatter(timeZone);

    return true;
  } catch {
    return false;
  }
}

// How far a time zone's clocks are ahead of UTC at a moment, in milliseconds.
function offsetAt(time: number, timeZone: string) {
  const seconds = Math.floor(time / 1000) * 1000;

  const parts: Record<string, string> = Object.fromEntries(
    wallClockFormatter(timeZone)
      .formatToParts(seconds)
      .map(({ type, value }) => [type, value]),
  );

  // Rather than `Date.UTC()`, which reads years 0 to 99 as 1900 to 1999.
  const wall = new Date(0);

  wall.setUTCFullYear(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
  );

  wall.setUTCHours(
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );

  return wall.getTime() - seconds;
}

// The moment a wall-clock time in a time zone is, with the wall-clock time
// written as though it were UTC. A time that happens twice, when clocks go
// back, is the earlier of the two. A time that never happens, when clocks go
// forward, is moved forward by the gap. That's what Temporal calls
// "compatible", and what `Date` does with a local time.
function instantOf(wall: number, timeZone: string) {
  const before = offsetAt(wall - day, timeZone);
  const after = offsetAt(wall + day, timeZone);

  const candidates = [wall - before, wall - after].filter(
    (time) => offsetAt(time, timeZone) === wall - time,
  );

  return candidates.length > 0 ? Math.min(...candidates) : wall - before;
}

// Every time zone's label for a language at one minute, shared by the fields
// that show the same one, as those without a value do.
let labels = { key: '', byTimeZone: new Map<string, string>() };

// Such as "America/New York (GMT-5)", in a language's own words.
function labelOf(timeZone: string, lang: string, time: number) {
  const key = `${lang} ${Math.floor(time / minute)}`;

  if (labels.key !== key) {
    labels = { key, byTimeZone: new Map() };
  }

  let label = labels.byTimeZone.get(timeZone);

  if (label === undefined) {
    label = `${timeZone.replaceAll('_', ' ')} (${offsetLabel(timeZone, lang, time)})`;
    labels.byTimeZone.set(timeZone, label);
  }

  return label;
}

// Such as "GMT-5", in a language's own words.
function offsetLabel(timeZone: string, lang: string, time: number) {
  const key = `${lang} ${timeZone}`;
  let formatter = offsetFormatters.get(key);

  if (!formatter) {
    // Undefined is the browser's own language.
    formatter = new Intl.DateTimeFormat(lang || undefined, {
      timeZone,
      timeZoneName: 'shortOffset',
    });

    offsetFormatters.set(key, formatter);
  }

  return formatter
    .formatToParts(time)
    .filter(({ type }) => type === 'timeZoneName')
    .map(({ value }) => value)
    .join('');
}

// Once the browser has nothing better to do, or after a second when it always
// has.
function whenIdle(callback: () => void) {
  /* v8 ignore next 5 */
  if (typeof globalThis.requestIdleCallback !== 'function') {
    // Older Safari.
    setTimeout(callback, 200);
    return;
  }

  requestIdleCallback(callback, { timeout: 1000 });
}

function browserTimeZone() {
  return new Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * A date and time field with no visual styles, around a native
 * `<input type="datetime-local">`, so it is typed into, picked from, and read
 * the way one is, with a native `<select>` of time zones beside it. Any picker
 * is the browser's own.
 *
 * The value is the input's: a "yyyy-mm-ddThh:mm" string, with ":ss" and
 * ".sss" when it has them, or an empty one. It's a time on a wall clock, as a
 * native input's is, and the time zone says whose wall clock. What a person
 * sees is formatted for their locale by the browser, but what's submitted and
 * read is always that one format.
 *
 * The time zone is an IANA name, such as "America/New_York". It's the
 * browser's own unless `time-zone` says otherwise, and the person can change
 * it from the select, which lists every time zone the browser knows, or only
 * those in `time-zones`. Each is shown with its offset from UTC at the value's
 * date, or at today's when there's no value. Changing it dispatches "input"
 * and "change", as a native select does, and leaves the value alone, so
 * 09:30 stays 09:30 and is a different moment.
 *
 * The value is submitted under `name`, as a native input's is, and the time
 * zone under `time-zone-name`, as a native select's would be, so a server gets
 * both without parsing either. `valueAsDate` is the moment they mean together,
 * which a native datetime-local input has no way to say.
 *
 * The label and the input are both in the shadow root, so a plain `for`
 * reference names it without crossing out of one. The select is named by the
 * label and then by its own, "Time zone" unless `time-zone-label` is set. The
 * host delegates focus, so clicking anywhere on it, or a `<label for>`
 * pointing at it, focuses the input.
 *
 * Validity is the native input's. `required`, `min`, `max` and `step` are
 * passed through to it, and whatever it decides is mirrored onto the host, so
 * `valueMissing`, `rangeUnderflow`, `rangeOverflow`, `stepMismatch` and
 * `badInput` all mean what they mean on an `<input>`. Like the value, `min`
 * and `max` are wall-clock times in the field's time zone. Nothing is
 * computed twice.
 *
 * Style it through its parts and through `:state(disabled)`, `:state(error)`,
 * `:state(readonly)` and `:state(required)`. Where the label sits relative to
 * the input, and the select relative to both, is layout, so it's left to the
 * styles around it.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {HTMLInputElement['autocomplete']} [autocomplete] - What the browser may fill it with, as a native input's `autocomplete` says.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [max] - The latest date and time allowed, as "yyyy-mm-ddThh:mm".
 * @attr {string} [min] - The earliest date and time allowed, as "yyyy-mm-ddThh:mm". Also where `step` counts from.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {boolean} [readonly=false] - Lets the user select the value but not change it, as `readonly` does a native input. The value is still submitted.
 * @attr {boolean} [required=false] - Makes it invalid while it has no value, as `required` does a native control.
 * @attr {string} [step] - In seconds, or "any". 60 when unset, so there's no seconds to fill in. Counted from `min` when there is one.
 * @attr {string} [time-zone] - An IANA time zone name, such as "America/New_York". The browser's own when unset, and when it's a time zone the browser doesn't know. Like `value`, the attribute is the default and the property is the current one, so the attribute doesn't change as the person picks another.
 * @attr {string} [time-zone-label] - The select's label, and so its accessible name along with `label`. "Time zone" in English when unset.
 * @attr {string} [time-zone-name] - The name the time zone is submitted under. It isn't submitted when unset, as a native select without a `name` isn't.
 * @attr {string} [time-zones] - The time zones to choose from, as space-separated IANA names, in the order they're listed. Every time zone the browser knows when unset. The current one is always listed, even when it isn't one of these.
 * @attr {string} [value=''] - A "yyyy-mm-ddThh:mm" string, with ":ss" and ".sss" when it has them. Like a native input, the attribute is the default value and the property is the current one, so the attribute doesn't change as the field is edited.
 *
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart description - Text about the field, and its validity message when it has one
 * @csspart fields - The input, and the select with its label
 * @csspart input - The input
 * @csspart label - The label
 * @csspart time-zone - The time zone select
 * @csspart time-zone-field - The select and its label
 * @csspart time-zone-label - The select's label
 * @csspart validity-message - The validity message, which says why the value is invalid
 *
 * @cssstate disabled - While it's disabled.
 * @cssstate error - While it's invalid and its validity message shows, which is once its validity is reported, as when its form is submitted.
 * @cssstate readonly - While it's read-only.
 * @cssstate required - While it's required, for styles such as an asterisk.
 *
 * @fires {Event} change - When the user changes its value or its time zone, as a native control's does. Setting either from code doesn't dispatch it.
 * @fires {Event} input - As the user changes its value or its time zone, as a native control's does. Setting either from code doesn't dispatch it.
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
 * @prop {string} validationMessage - What's wrong, as the validity message says it: the message given to `setCustomValidity()` or `setValidity()`, or else the browser's own. Empty while it's valid.
 *
 * @readonly
 * @prop {ValidityState} validity - Its `ValidityState`, as a native control's.
 *
 * @prop {Date | null} valueAsDate - The moment `value` is in `timeZone`, as a `Date`, or `null` when empty. A native datetime-local input's is always `null`, since it has no time zone. A time that happens twice, when clocks go back, is the earlier one, and a time that never happens, when they go forward, is moved forward by the gap. Setting it sets `value` to the `Date`'s wall-clock time in `timeZone`.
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
 * @method showPicker - Opens the browser's date and time picker, where it has one. It's the native input's, so it throws where that one does, such as without a user gesture.
 */
export default class DateTimeField extends LitElement {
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

  @property({ reflect: true, type: Boolean })
  disabled = false;

  @property({ attribute: 'hide-label', reflect: true, type: Boolean })
  hideLabel = false;

  /**
   * The latest date and time allowed, as "yyyy-mm-ddThh:mm".
   */
  @property({ reflect: true })
  max?: string;

  /**
   * The earliest date and time allowed, as "yyyy-mm-ddThh:mm". Also where
   * `step` counts from.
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
   * In seconds, or "any". 60 when unset, so there's no seconds to fill in.
   * Counted from `min` when there is one.
   */
  // A string rather than a number because "any" is one of its values, and
  // the input takes it as an attribute either way.
  @property({ reflect: true })
  step?: string;

  /**
   * An IANA time zone name, such as "America/New_York". The browser's own
   * when unset, and when it's a time zone the browser doesn't know. Like
   * `value`, the attribute is the default and the property is the current
   * one, so the attribute doesn't change as the person picks another.
   */
  @property({ attribute: 'time-zone' })
  timeZone: string = browserTimeZone();

  /**
   * The select's label, and so its accessible name along with `label`. "Time
   * zone" in English when unset.
   */
  @property({ attribute: 'time-zone-label', reflect: true })
  timeZoneLabel?: string;

  /**
   * The name the time zone is submitted under. It isn't submitted when unset,
   * as a native select without a `name` isn't.
   */
  @property({ attribute: 'time-zone-name', reflect: true })
  timeZoneName?: string;

  /**
   * The time zones to choose from, as space-separated IANA names, in the order
   * they're listed. Every time zone the browser knows when unset. The current
   * one is always listed, even when it isn't one of these.
   */
  @property({ attribute: 'time-zones', reflect: true })
  timeZones?: string;

  /**
   * A "yyyy-mm-ddThh:mm" string, with ":ss" and ".sss" when it has them. Like
   * a native input, the attribute is the default value and the property is
   * the current one, so the attribute doesn't change as the field is edited.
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

  // Date Time Picker sets its own states on it, and an element's internals
  // can only be attached once.
  /** @internal For Slab's own subclasses. Not public API. */
  protected get internals(): ElementInternals {
    return this.#internals;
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

  /**
   * The moment `value` is in `timeZone`, as a `Date`, or `null` when empty. A
   * native datetime-local input's is always `null`, since it has no time
   * zone. A time that happens twice, when clocks go back, is the earlier one,
   * and a time that never happens, when they go forward, is moved forward by
   * the gap. Setting it sets `value` to the `Date`'s wall-clock time in
   * `timeZone`.
   *
   * @default null
   */
  get valueAsDate(): Date | null {
    // Rendering reads it before the input has had a chance to throw out a
    // value that isn't a date and time.
    const wall = Date.parse(`${this.value}Z`);

    return this.value === '' || Number.isNaN(wall)
      ? null
      : new Date(instantOf(wall, this.#timeZone));
  }

  // Written the shortest way, as a native input writes it: seconds left off
  // when they and the milliseconds are zero, and trailing zeros left off the
  // milliseconds.
  set valueAsDate(date: Date | null) {
    this.value =
      date === null || Number.isNaN(date.getTime())
        ? ''
        : new Date(date.getTime() + offsetAt(date.getTime(), this.#timeZone))
            .toISOString()
            .slice(0, 23)
            .replace(/\.?0+$/, '')
            .replace(/:00$/, '');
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

  override firstUpdated() {
    whenIdle(() => {
      this.isEveryTimeZoneRendered = true;
    });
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
    // Whatever was typed goes, even text that isn't a date and time, which leaves the
    // input's value empty and so the same as before.
    if (this.#inputElementRef.value) {
      this.#inputElementRef.value.value = '';
    }

    this.value = this.getAttribute('value') ?? '';
    this.timeZone = this.getAttribute('time-zone') ?? browserTimeZone();
    this.resetValidityFeedback();
  }

  // It's only ever given what `#updateFormValue()` set, which is the value
  // under `name` and the time zone under `time-zone-name`, or nothing when it
  // had nothing to submit.
  formStateRestoreCallback(state: string | File | FormData | null): void {
    const data = state instanceof FormData ? state : new FormData();
    const value = data.get(this.name);
    const timeZone = data.get(this.timeZoneName ?? '');

    this.value = typeof value === 'string' ? value : '';

    if (typeof timeZone === 'string') {
      this.timeZone = timeZone;
    }
  }

  override render() {
    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    //
    // The select is named by the label and then by its own, so a screenreader
    // reads what the time zone is for along with that it's one. A native
    // select has no `readonly`, so a read-only one is disabled instead. Its
    // time zone is still submitted.
    return html`<label for="input" id="label" part="label">
        <!-- The label -->
        ${this.label}
      </label>

      <div part="fields">
        <!-- The input, and the select with its label -->
        ${this.renderControl(
          html`<input
            aria-describedby="description"
            aria-invalid=${this.#isShowValidationFeedback ? 'true' : 'false'}
            data-test="input"
            id="input"
            max=${ifDefined(this.max)}
            min=${ifDefined(this.min)}
            part="input"
            type="datetime-local"
            ?disabled=${this.#isDisabled}
            ?readonly=${this.readonly}
            ?required=${this.required}
            @blur=${this.#onInputBlur}
            @change=${this.#onInputChangeOrInput}
            @input=${this.#onInputChangeOrInput}
            @keydown=${this.#onInputKeydown}
            ${ref(this.#inputElementRef)}
          />`,
        )}

        <div part="time-zone-field">
          <!-- The select and its label -->
          <label for="time-zone" id="time-zone-label" part="time-zone-label">
            <!-- The select's label -->
            ${this.timeZoneLabel ?? this.#strings.value.dateTimeFieldTimeZone}
          </label>

          <select
            aria-labelledby="label time-zone-label"
            data-test="time-zone"
            id="time-zone"
            part="time-zone"
            ?disabled=${this.#isDisabled || this.readonly}
            @change=${this.#onSelectChangeOrInput}
            @focus=${this.#onSelectFocusOrPointerDown}
            @input=${this.#onSelectChangeOrInput}
            @pointerdown=${this.#onSelectFocusOrPointerDown}
            ${ref(this.#selectElementRef)}
          >
            <!-- The time zone select -->
            ${this.#renderTimeZoneOptions()}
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
      </div>`;
  }

  // What's in the input's place, given the input. Date Time Picker overrides
  // it to put a button beside the input and a calendar in a popover, and
  // inherits everything else.
  /** @internal For Slab's own subclasses. Not public API. */
  protected renderControl(input: TemplateResult): TemplateResult {
    return input;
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
      this.#inputElementRef.value,
    );
  }

  setValidity(flags?: ValidityStateFlags, message?: string): void {
    // From here on the consumer owns validity, so the native input's stops
    // being mirrored onto the host.
    this.#hasCustomValidity = true;
    this.validityMessage = message;

    this.#internals.setValidity(flags, ' ', this.#inputElementRef.value);
  }

  /**
   * Opens the browser's date and time picker, where it has one. It's the
   * native input's, so it throws where that one does, such as without a user
   * gesture.
   */
  showPicker(): void {
    this.#inputElementRef.value?.showPicker();
  }

  // Untyped because `isFormDisabled` is private, and `PropertyValues<this>`
  // only knows public keys.
  override updated(changes: PropertyValues) {
    const input = this.#inputElementRef.value;

    this.#writeValue();

    // Set here rather than in the template because the template binding is
    // checked against lit-analyzer's list of autocomplete tokens, which is
    // narrower than the platform's.
    if (input) {
      input.autocomplete = this.autocomplete ?? '';
    }

    // Also set here rather than in the template: lit-analyzer types `step` as
    // a number, and the platform also takes "any".
    if (input && this.step === undefined) {
      input.removeAttribute('step');
    } else if (input && this.step !== undefined) {
      input.setAttribute('step', this.step);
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

  // There are over 400, which take the browser many times longer to lay out than
  // the rest of the field. So only the current one is rendered at first, and
  // the others once the browser's idle or the select is about to be used.
  @state()
  private isEveryTimeZoneRendered = false;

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

  #selectElementRef = createRef<HTMLSelectElement>();

  #strings = new StringsController(this, dateTimeFieldStrings);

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

  // The time zone in use: `timeZone`, or the browser's own when that's one
  // the browser doesn't know, the way an input falls back from a `type` it
  // doesn't know.
  get #timeZone() {
    return isKnownTimeZone(this.timeZone) ? this.timeZone : browserTimeZone();
  }

  // The current one is always among them.
  get #timeZonesShown() {
    const current = this.#timeZone;

    const listed = this.timeZones
      ?.split(/\s+/)
      .filter((timeZone) => isKnownTimeZone(timeZone));

    // A list of the consumer's own is short, so it's never put off.
    if (!listed?.length && !this.isEveryTimeZoneRendered) {
      return [current];
    }

    const timeZones = listed?.length
      ? listed
      : Intl.supportedValuesOf('timeZone');

    return timeZones.includes(current) ? timeZones : [current, ...timeZones];
  }

  #onInputBlur() {
    // The input doesn't dispatch "input" when it's only partly filled in, so
    // this is the first the host hears of it.
    this.#updateValidity();

    this.isBlurring = true;
    this.reportValidity();
    this.isBlurring = false;
  }

  #onInputChangeOrInput(event: Event) {
    if (event.target instanceof HTMLInputElement) {
      this.value = event.target.value;
    }

    this.#redispatch(event);
  }

  #onInputKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      // As on blur, so a partly filled in input keeps the form from
      // submitting, as a native one does.
      this.#updateValidity();
      submitForm(this.form);
    }
  }

  #onSelectChangeOrInput(event: Event) {
    if (event.target instanceof HTMLSelectElement) {
      this.timeZone = event.target.value;
    }

    this.#redispatch(event);
  }

  // Before the browser opens its list or a key moves through it, so every time
  // zone is there.
  #onSelectFocusOrPointerDown() {
    this.isEveryTimeZoneRendered = true;
    this.performUpdate();
  }

  // The analyzer's `add-events` plugin can't see events dispatched by a
  // native control inside a component, and reads their names from the
  // source. So each is dispatched by name from the host instead.
  //
  // "input" composes, so the original is stopped first or it would escape
  // alongside this one. "change" doesn't compose and never leaves the shadow
  // root, so there's nothing to stop.
  #redispatch(event: Event) {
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

  // Each with its offset at the value's moment, or now when there's no value,
  // since an offset changes with daylight saving time. Only when something
  // they show has changed, rather than all of them for each key typed into the
  // input.
  #renderTimeZoneOptions() {
    const current = this.#timeZone;
    const isEvery = this.isEveryTimeZoneRendered;
    const lang = langOf(this);
    const time = this.valueAsDate?.getTime() ?? Date.now();

    return guard(
      [current, isEvery, lang, Math.floor(time / minute), this.timeZones],
      () =>
        this.#timeZonesShown.map(
          (timeZone) =>
            html`<option value=${timeZone} ?selected=${timeZone === current}>
              ${labelOf(timeZone, lang, time)}
            </option>`,
        ),
    );
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // Both are submitted, as an input and a select with names would be, and
  // neither when it's disabled.
  #updateFormValue() {
    if (this.#isDisabled) {
      this.#internals.setFormValue(null);

      return;
    }

    const data = new FormData();

    if (this.name !== '') {
      data.append(this.name, this.value);
    }

    if (this.timeZoneName) {
      data.append(this.timeZoneName, this.#timeZone);
    }

    this.#internals.setFormValue(data);
  }

  // The native input is the one deciding. Reading its `validity` and copying
  // the flags across is all this does: no rule is reimplemented here, so
  // `min`, `max` and `step` behave the way they do on an `<input>`.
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
        rangeOverflow: input.validity.rangeOverflow,
        rangeUnderflow: input.validity.rangeUnderflow,
        stepMismatch: input.validity.stepMismatch,
        valueMissing: input.validity.valueMissing,
      },
      // A space in case the browser has no message, since one that's invalid
      // has to have one.
      /* v8 ignore next */
      input.validationMessage || ' ',
      input,
    );
  }

  #writeValue() {
    const input = this.#inputElementRef.value;
    const select = this.#selectElementRef.value;

    // Set here rather than in the template, and only when it differs. Writing
    // the value back on every change would clear the input's record of having
    // been edited by the user, the same as it would on Text Field.
    if (input && input.value !== this.value) {
      input.value = this.value;

      // The input sanitizes what it's given: anything that isn't a valid
      // "yyyy-mm-ddThh:mm", such as "2026-11-29 09:30", becomes an empty
      // string. The host takes that back rather than holding, and submitting,
      // a value the input threw away.
      if (input.value !== this.value) {
        this.value = input.value;
      }
    }

    // The current time zone is always one of the options, so this always
    // finds one.
    if (select && select.value !== this.#timeZone) {
      select.value = this.#timeZone;
    }
  }
}
