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
import RovingTabindex from './library/roving-tabindex.js';
import Radio from './radio-group.radio.class.js';
import styles from './radio-group.styles.js';
import afterReflection from './library/after-reflection.js';
import browserValidationMessage from './library/browser-validation-message.js';
import submitForm from './library/submit-form.js';

/**
 * A group of Radios with no visual styles, with one label, one value, and one
 * validity for all of them.
 *
 * Radios are found by class rather than by tag name, so your subclass of Radio
 * can be named anything. The group does what native radios do for each other:
 * exactly one is checked, exactly one is tabbable, and the arrow keys move
 * between them, wrapping at each end and skipping disabled ones. In a
 * right-to-left page, Left and Right swap, as they do for native radios.
 *
 * It dispatches no "input" or "change" of its own. A Radio's bubble up through
 * it, as a native radio's do through a `<fieldset>`, so a listener on the group
 * hears every one and reads the group's `value`.
 *
 * Style it through its parts and through `:state(disabled)`, `:state(error)`,
 * and `:state(required)`. How the Radios are arranged is layout, so it's left
 * to the styles around them.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {boolean} [required=false] - Makes it invalid while it has no value, as `required` does a native control.
 * @attr {string} [value=''] - The value of the checked and enabled Radio. Not reflected, to match a native control.
 *
 * @slot {Radio}
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart description - Text about the group, and its validity message when it has one
 * @csspart label - The label
 * @csspart radios - The Radios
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
export default class RadioGroup extends LitElement {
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
   * The value of the checked and enabled Radio. Not reflected, to match a
   * native control.
   *
   * @default ''
   */
  @property()
  get value(): string {
    return this.#value;
  }

  set value(value: string) {
    this.#value = value;

    if (this.#isSettingValue) {
      return;
    }

    for (const radio of this.#radios) {
      const isChecked = value !== '' && radio.value === value;

      radio.checked = isChecked;
      radio.tabIndex = isChecked ? 0 : -1;

      // A disabled Radio named by `value` is likely a mistake, but the value
      // will be submitted either way. Enabling it at least makes that visible
      // rather than silent.
      if (isChecked && radio.disabled) {
        radio.disabled = false;
      }
    }

    // Whether it's empty or names no Radio, one still has to be reachable.
    if (!this.#checked) {
      this.#makeOneTabbable();
    }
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

  checkValidity(): boolean {
    // So the "invalid" handler knows not to take focus. `checkValidity()`
    // reports nothing to the user, so nothing should move.
    this.isCheckingValidity = true;
    const isValid = this.#internals.checkValidity();
    this.isCheckingValidity = false;

    return isValid;
  }

  override firstUpdated() {
    this.#settle();
  }

  override focus(options?: FocusOptions) {
    // Exactly one Radio is tabbable once the group has settled, and it's the
    // one focus belongs on: the checked one, or the first enabled one.
    this.#rovingTabindex.tabbableItem?.focus(options);
  }

  formDisabledCallback(isDisabled: boolean): void {
    afterReflection(() => {
      this.isFormDisabled = isDisabled;
    });
  }

  formResetCallback(): void {
    for (const radio of this.#radios) {
      radio.checked = radio.hasAttribute('checked');
    }

    this.#deriveValue();
    this.#makeOneTabbable();
    this.resetValidityFeedback();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    // It's only ever given what `#updateFormValue()` set, which is a string,
    // or nothing.
    this.#isRestored = true;
    this.value = typeof state === 'string' ? state : '';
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
        aria-invalid=${this.#isShowValidationFeedback ? 'true' : 'false'}
        aria-labelledby="label description"
        aria-required=${this.required ? 'true' : 'false'}
        part="radios"
        role="radiogroup"
        @click=${this.#onClick}
        @focusout=${this.#onFocusOut}
        @keydown=${this.#onKeydown}
      >
        <!-- The Radios -->
        <slot ${assertSlot([Radio])} @slotchange=${this.#onSlotChange}>
          <!-- @type {Radio} -->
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

      // Only pushed down when the group is disabled, or when it has actually
      // changed. Otherwise the first update, where there's no previous value,
      // would enable every Radio that disabled itself.
      const isChange =
        changes.get('disabled') !== undefined ||
        changes.get('isFormDisabled') !== undefined;

      if (this.#isDisabled || isChange) {
        this.#isSettingDisabled = true;

        for (const radio of this.#radios) {
          radio.disabled = this.#isDisabled;
        }

        this.#isSettingDisabled = false;
        this.#deriveValue();
        this.#makeOneTabbable();
      }
    }

    if (changes.has('required')) {
      this.#setState('required', this.required);
      this.#updateValidity();
    }

    if (changes.has('name')) {
      this.#updateFormValue();
    }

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

    this.addEventListener('private-checked-change', this.#onCheckedChange);
    this.addEventListener('private-connected', this.#onConnected);
    this.addEventListener('private-disabled-change', this.#onDisabledChange);
    this.addEventListener('private-value-change', this.#onValueChange);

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

        // The browser ignores this when another control is the first invalid one.
        if (this.form?.querySelector(':invalid') === this) {
          this.#firstEnabled?.focus();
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

  #hasCustomValidity = false;

  // reconciled once, rather than every time one announces itself.
  #hasSettled = false;

  #internals: ElementInternals;

  #invalidEvent?: Event;

  // So a Radio disabling itself is told apart from the group disabling all of
  // them, which shouldn't move the tabbable one around.
  #isRestored = false;

  #isSettingDisabled = false;

  // So the initial `value` and the Radios' own `checked` attributes are

  // So writing `value` back as an attribute doesn't come round through the
  // setter and undo what the Radios said.
  #isSettingValue = false;

  // The Radio `value` came from, to tell when it's removed.
  #lastChecked?: Radio;

  // Wrapping at each end, the way native radios do. Either pair of arrows
  // moves, and there's no Home or End.
  #rovingTabindex = new RovingTabindex<Radio>({
    hasHomeAndEnd: false,
    isNavigable: ({ disabled }) => !disabled,
    items: () => this.#radios,
    orientation: () => 'both',
  });

  #value = '';

  // What a validation message is anchored to, so reporting validity takes
  // focus somewhere sensible.
  get #anchor() {
    return this.#firstEnabled;
  }

  get #checked() {
    return this.#radios.find(({ checked, disabled }) => checked && !disabled);
  }

  get #enabled() {
    return this.#radios.filter(({ disabled }) => !disabled);
  }

  get #firstEnabled() {
    return this.#enabled.at(0);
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

  // Direct children rather than a query, so a renamed subclass still counts
  // and a Radio inside another component doesn't.
  get #radios() {
    return [...this.children].filter((element) => {
      return element instanceof Radio;
    });
  }

  #onCheckedChange = (event: Event) => {
    if (!this.#isOwn(event) || !(event.target instanceof Radio)) {
      return;
    }

    // One at a time, the way native radios do it.
    if (event.target.checked) {
      for (const radio of this.#radios) {
        if (radio !== event.target) {
          radio.checked = false;
          radio.tabIndex = -1;
        }
      }

      event.target.tabIndex = 0;
    }

    this.#deriveValue();
  };

  #onClick = (event: MouseEvent) => {
    const radio = this.#radios.find((radio) => {
      return event.target instanceof Node && radio.contains(event.target);
    });

    // Not every click is on a Radio. A design with padding around them has
    // room to click between.
    if (radio) {
      this.#check(radio);
    }
  };

  #onConnected = (event: Event) => {
    if (!this.#isOwn(event)) {
      return;
    }

    this.#settle();
  };

  #onDisabledChange = (event: Event) => {
    if (
      this.#isSettingDisabled ||
      !this.#isOwn(event) ||
      !(event.target instanceof Radio)
    ) {
      return;
    }

    this.#deriveValue();

    // The tabbable Radio can't be a disabled one.
    if (event.target.disabled && event.target.tabIndex === 0) {
      event.target.tabIndex = -1;
    }

    this.#makeOneTabbable();
  };

  #onFocusOut = () => {
    this.isBlurring = true;
    this.reportValidity();
    this.isBlurring = false;
  };

  #onKeydown = (event: KeyboardEvent) => {
    const radio = this.#radios.find((radio) => radio === event.target);

    if (!radio || radio.disabled) {
      return;
    }

    if (event.key === 'Enter') {
      submitForm(this.form);

      return;
    }

    if (event.key === ' ') {
      event.preventDefault(); // Prevent page scroll
      this.#check(radio);

      return;
    }

    // Those are the browser's own shortcuts, such as Alt and Left for Back.
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const next = this.#rovingTabindex.next(event, radio);

    if (next) {
      event.preventDefault(); // Prevent page scroll
      this.#check(next);
    }
  };

  // The Radio its value came from may have been removed, and the value goes with
  // it. Not when no Radio was ever checked for it, since one may be on its way.
  #onSlotChange = () => {
    if (this.#lastChecked && this.#lastChecked.parentElement !== this) {
      this.#deriveValue();
      this.#makeOneTabbable();
    }
  };

  #onValueChange = (event: Event) => {
    if (!this.#isOwn(event)) {
      return;
    }

    this.#deriveValue();
  };

  #check(radio: Radio) {
    radio.privateCheck();
    radio.tabIndex = 0;
    radio.focus();
  }

  // Set from the Radios rather than through `value`, whose setter is for the
  // consumer and would check and uncheck them right back.
  #deriveValue() {
    this.#lastChecked = this.#checked;
    this.#value = this.#lastChecked?.value ?? '';

    this.#updateFormValue();
    this.#updateValidity();
    this.requestUpdate();
  }

  #isOwn(event: Event) {
    return event.target instanceof Radio && event.target.parentElement === this;
  }

  // Exactly one Radio is tabbable: the checked one, or the first enabled one
  // when none is checked, so Tab reaches the group once.
  #makeOneTabbable() {
    this.#rovingTabindex.makeTabbable(this.#checked);
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // Run once the Radios are there, and again whenever one announces itself.
  #settle() {
    if (this.#radios.filter(({ checked }) => checked).length > 1) {
      throw new Error('Only one Radio may be `checked` at a time.');
    }

    if (this.#isDisabled) {
      this.#isSettingDisabled = true;

      for (const radio of this.#radios) {
        radio.disabled = true;
      }

      this.#isSettingDisabled = false;
    }

    // Decided once, and from the `checked` attributes rather than from the
    // properties, because `value` would otherwise check a Radio on the first
    // pass and there'd be nothing left for this to tell apart.
    if (!this.#hasSettled && this.#radios.length > 0) {
      this.#hasSettled = true;

      const declared = this.#radios.findLast((radio) => {
        return radio.hasAttribute('checked') && !radio.disabled;
      });

      // A Radio that says it's checked wins over the initial `value`, the
      // same as one checked later would. The attribute follows it, since
      // that's what `form.reset()` goes back to.
      // What the user had chosen before the browser restored the page wins over
      // both.
      if (declared && !this.#isRestored) {
        for (const radio of this.#radios) {
          radio.checked = radio === declared;
        }

        this.#deriveValue();

        this.#isSettingValue = true;
        this.setAttribute('value', this.#value);
        this.#isSettingValue = false;
      } else if (this.#isRestored || this.#value !== '') {
        this.value = this.#value;
      }
    }

    this.#makeOneTabbable();
    this.#deriveValue();
  }

  #updateFormValue() {
    const isSubmittable =
      this.name !== '' && !this.#isDisabled && this.#value !== '';

    this.#internals.setFormValue(
      isSubmittable ? this.#value : null,
      this.#value,
    );
  }

  #updateValidity() {
    // The consumer owns validity once they've set it themselves.
    if (this.#hasCustomValidity) {
      return;
    }

    if (this.required && !this.#checked) {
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
