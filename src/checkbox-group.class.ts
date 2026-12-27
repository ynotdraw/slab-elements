import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { when } from 'lit/directives/when.js';
import LitElement from './library/lit-element.js';
import slab from './library/version.js';
import handleLabelClicks from './library/label-click.js';
import assertSlot from './library/assert-slot.js';
import isFormCheckingValidity from './library/is-form-checking-validity.js';
import {
  isInvalidCancelled,
  preventValidationBubble,
} from './library/validation-bubble.js';
import required from './library/required.js';
import Checkbox from './checkbox.class.js';
import styles from './checkbox-group.styles.js';
import afterReflection from './library/after-reflection.js';
import browserValidationMessage from './library/browser-validation-message.js';

/**
 * A group of Checkboxes with no visual styles, with one label and one validity
 * for all of them.
 *
 * Checkboxes are found by class rather than by tag name, so your subclass of
 * Checkbox can be named anything. The group's `values` are the values of every
 * Checkbox that is checked and enabled, in the order they were checked, and
 * its `value` is the first of them, as a Listbox's are.
 *
 * It dispatches no "input" or "change" of its own. A Checkbox's bubble up
 * through it, as a native checkbox's do through a `<fieldset>`, so a listener
 * on the group hears every one and reads the group's `values`.
 *
 * Style it through its parts and through `:state(disabled)`, `:state(error)`,
 * and `:state(required)`. How the Checkboxes are arranged is layout, so it's
 * left to the styles around them.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {boolean} [required=false] - Makes it invalid while it has no value, as `required` does a native control.
 * @attr {string} [value=''] - The value of the first checked and enabled Checkbox, in the order they were checked. Setting it checks the Checkbox with that value, and only that one. Not reflected, to match a native control.
 *
 * @slot {Checkbox}
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart description - Text about the group, and its validity message when it has one
 * @csspart group - The Checkboxes
 * @csspart label - The label
 * @csspart validity-message - The validity message, which says why the value is invalid
 *
 * @cssstate disabled - While it's disabled.
 * @cssstate error - While it's invalid and its validity message shows, which is once its validity is reported, as when its form is submitted.
 * @cssstate required - While it's required, for styles such as an asterisk.
 *
 * @fires {Event} invalid - When a check finds its value invalid, as a native control's does. Cancel it to leave the validity message unshown, after a blur, a submit or `reportValidity()`, and focus where it is.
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
 * @prop {string[]} values - The value of every checked and enabled Checkbox, in the order they were checked. Setting it checks the Checkboxes with those values, and only those.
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
export default class CheckboxGroup extends LitElement {
  static formAssociated = true;

  @property({ reflect: true })
  @required
  label?: string;

  @property({ reflect: true, type: Boolean })
  disabled = false;

  @property({ attribute: 'hide-label', reflect: true, type: Boolean })
  hideLabel = false;

  @property({ reflect: true, useDefault: true })
  name = '';

  @property({ reflect: true, type: Boolean })
  required = false;

  /**
   * The value of the first checked and enabled Checkbox, in the order they
   * were checked. Setting it checks the Checkbox with that value, and only
   * that one. Not reflected, to match a native control.
   *
   * @default ''
   */
  @property()
  get value(): string {
    return this.#values.at(0) ?? '';
  }

  set value(value: string) {
    this.values = value === '' ? [] : [value];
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
   * The value of every checked and enabled Checkbox, in the order they were
   * checked. Setting it checks the Checkboxes with those values, and only
   * those.
   *
   * @default []
   */
  @property({ attribute: false })
  get values(): string[] {
    return this.#values;
  }

  set values(values: string[]) {
    this.#values = values;
    this.#pendingValues = values;

    for (const checkbox of this.#checkboxes) {
      // An empty value means "no value", so it never matches.
      const isChecked = values.some(
        (value) => value !== '' && value === checkbox.value,
      );

      // Only Checkboxes with a value are unchecked, so one the user checked
      // that has no value is left alone. As little of what isn't ours to
      // change as possible.
      if (isChecked) {
        checkbox.checked = true;
      } else if (checkbox.value !== '') {
        checkbox.checked = false;
      }

      // A disabled Checkbox named in `values` is likely a mistake, but the
      // value will be submitted either way. Enabling it at least makes that
      // visible rather than silent.
      if (checkbox.checked && checkbox.disabled) {
        checkbox.disabled = false;
      }
    }

    this.#updateFormValue();
    this.requestUpdate();
  }

  checkValidity(): boolean {
    // So the "invalid" handler knows not to take focus. `checkValidity()`
    // reports nothing to the user, so nothing should move.
    this.isCheckingValidity = true;
    const isValid = this.#internals.checkValidity();
    this.isCheckingValidity = false;

    return isValid;
  }

  override focus(options?: FocusOptions) {
    const checkbox = this.#checkboxes.find(({ disabled }) => !disabled);
    checkbox?.focus(options);
  }

  formDisabledCallback(isDisabled: boolean): void {
    afterReflection(() => {
      this.isFormDisabled = isDisabled;
    });
  }

  formResetCallback(): void {
    this.#pendingValues = [];

    for (const checkbox of this.#checkboxes) {
      checkbox.formResetCallback();
    }

    this.resetValidityFeedback();
  }

  override render() {
    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    //
    // The description names the group rather than describing it, because
    // VoiceOver doesn't read `aria-describedby` on one.
    return html`<span id="label" part="label">
        <!-- The label -->
        ${this.label}
      </span>

      <div
        aria-labelledby="label description"
        part="group"
        role="group"
        @focusin=${this.#onFocusIn}
        @focusout=${this.#onFocusOut}
      >
        <!-- The Checkboxes -->
        <slot ${assertSlot([Checkbox])} @slotchange=${this.#onSlotChange}>
          <!-- @type {Checkbox} -->
        </slot>
      </div>

      <div id="description" part="description">
        <!-- Text about the group, and its validity message when it has one -->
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
      this.#anchor,
    );
  }

  setValidity(flags?: ValidityStateFlags, message?: string): void {
    // From here on the consumer owns validity, so `required` stops setting it.
    this.#hasCustomValidity = true;
    this.validityMessage = message;

    this.#internals.setValidity(flags, ' ', this.#anchor);
  }

  // only knows public keys.
  override updated(changes: PropertyValues) {
    if (changes.has('disabled') || changes.has('isFormDisabled')) {
      this.#setState('disabled', this.#isDisabled);

      // Only pushed down when the Group is disabled, or when it has actually
      // changed. Otherwise the first update, where there's no previous value,
      // would enable every Checkbox that disabled itself.
      const isChange =
        changes.get('disabled') !== undefined ||
        changes.get('isFormDisabled') !== undefined;

      if (this.#isDisabled || isChange) {
        for (const checkbox of this.#checkboxes) {
          checkbox.disabled = this.#isDisabled;
        }
      }
    }

    if (changes.has('required')) {
      this.#setState('required', this.required);
      this.#updateValidity();
    }

    if (changes.has('name') || changes.has('value')) {
      this.#updateFormValue();
    }

    this.#setState('error', this.#isShowValidationFeedback);

    for (const checkbox of this.#checkboxes) {
      checkbox.privateSetGroupInvalid(this.#isShowValidationFeedback);
    }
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

    this.addEventListener('change', this.#onChange);
    this.addEventListener('private-checked-change', this.#onCheckedChange);
    this.addEventListener('private-connected', this.#onConnectedOrValueChange);
    this.addEventListener('private-disabled-change', this.#onDisabledChange);

    this.addEventListener(
      'private-value-change',
      this.#onConnectedOrValueChange,
    );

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
        // one. A Checkbox that already has focus keeps it.
        if (this.form?.querySelector(':invalid') === this && !this.#focused) {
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

  // Checked and enabled Checkboxes, in the order they were checked, which is
  // the order of `values`.
  #checked = new Set<Checkbox>();

  #focused: Checkbox | null = null;

  #hasCustomValidity = false;

  #internals: ElementInternals;

  #invalidEvent?: Event;

  // What `values` was last set to, until the user checks or unchecks one, so
  // Checkboxes added later with those values are checked too.
  #pendingValues: string[] = [];

  #values: string[] = [];

  // What a validation message is anchored to, so reporting validity takes
  // focus somewhere sensible.
  get #anchor() {
    return this.#focused ?? this.#checkboxes.find(({ disabled }) => !disabled);
  }

  // Direct children rather than a query, so a renamed subclass still counts
  // and a Checkbox inside another component doesn't.
  get #checkboxes() {
    return [...this.children].filter((element) => {
      return element instanceof Checkbox;
    });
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

  // From a Checkbox, once the user has checked or unchecked it.
  #onChange = () => {
    this.#pendingValues = [];
  };

  #onCheckedChange = (event: Event) => {
    if (!this.#isOwn(event) || !(event.target instanceof Checkbox)) {
      return;
    }

    if (event.target.checked && !event.target.disabled) {
      this.#checked.add(event.target);
    } else {
      this.#checked.delete(event.target);
    }

    this.#deriveValue();
  };

  #onConnectedOrValueChange = (event: Event) => {
    if (!this.#isOwn(event)) {
      return;
    }

    if (event.target instanceof Checkbox) {
      // One that `values` named before it arrived.
      if (
        event.type === 'private-connected' &&
        event.target.value !== '' &&
        this.#pendingValues.includes(event.target.value)
      ) {
        event.target.checked = true;
      }

      // One that arrives while the Group is showing it's invalid.
      event.target.privateSetGroupInvalid(this.#isShowValidationFeedback);
    }

    this.#deriveValue();
  };

  #onDisabledChange = (event: Event) => {
    if (!this.#isOwn(event) || !(event.target instanceof Checkbox)) {
      return;
    }

    if (event.target.disabled) {
      this.#checked.delete(event.target);
    } else if (event.target.checked) {
      this.#checked.add(event.target);
    }

    this.#deriveValue();
  };

  #onFocusIn = (event: FocusEvent) => {
    if (event.target instanceof Checkbox) {
      this.#focused = event.target;
    }
  };

  #onFocusOut = (event: FocusEvent) => {
    this.#focused = null;

    const last = this.#checkboxes.findLast(({ disabled }) => !disabled);

    // Validity is reported once the group as a whole has been left, which is
    // when its last enabled Checkbox loses focus.
    if (event.target === last) {
      this.isBlurring = true;
      this.reportValidity();
      this.isBlurring = false;
    }
  };

  // A Checkbox that's been removed takes its value with it.
  #onSlotChange = () => {
    const removed = [...this.#checked].filter((checkbox) => {
      return checkbox.parentElement !== this;
    });

    if (removed.length > 0) {
      for (const checkbox of removed) {
        this.#checked.delete(checkbox);
      }

      this.#deriveValue();
    }
  };

  // Set from the Checkboxes rather than through `values`, whose setter is for
  // the consumer and would check and uncheck them right back.
  #deriveValue() {
    this.#values = [...this.#checked].map(({ value }) => value);

    this.#updateFormValue();
    this.#updateValidity();
    this.requestUpdate();
  }

  #isOwn(event: Event) {
    return (
      event.target instanceof Checkbox && event.target.parentElement === this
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
    if (this.name === '' || this.#isDisabled || this.#values.length === 0) {
      this.#internals.setFormValue(null);

      return;
    }

    // One entry per value, the way a group of native checkboxes submits,
    // rather than one entry holding all of them. A Checkbox with no value
    // counts toward the group but has nothing to submit.
    const values = this.#values.filter((value) => value !== '');

    if (values.length === 0) {
      this.#internals.setFormValue(null);

      return;
    }

    const data = new FormData();

    for (const value of values) {
      data.append(this.name, value);
    }

    this.#internals.setFormValue(data);
  }

  #updateValidity() {
    // The consumer owns validity once they've set it themselves.
    if (this.#hasCustomValidity) {
      return;
    }

    if (this.required && this.#values.length === 0) {
      this.#internals.setValidity(
        { customError: Boolean(this.validityMessage), valueMissing: true },
        browserValidationMessage('choose'),
        this.#anchor,
      );

      return;
    }

    // A message from `setCustomValidity()` keeps it invalid, or the next update
    // would clear it.
    if (this.validityMessage) {
      this.#internals.setValidity({ customError: true }, ' ', this.#anchor);

      return;
    }

    this.#internals.setValidity({});
  }
}
