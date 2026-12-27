import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { when } from 'lit/directives/when.js';
import LitElement from './library/lit-element.js';
import slab from './library/version.js';
import announce from './library/announce.js';
import AriaForwarding from './library/aria-forwarding.js';
import handleLabelClicks from './library/label-click.js';
import StringsController, { tagsInputStrings } from './library/strings.js';
import afterReflection from './library/after-reflection.js';
import isFormCheckingValidity from './library/is-form-checking-validity.js';
import {
  isInvalidCancelled,
  preventValidationBubble,
} from './library/validation-bubble.js';
import required from './library/required.js';
import TagsController from './library/tags-controller.js';
import styles from './tags-input.styles.js';
import browserValidationMessage from './library/browser-validation-message.js';
import isComposing from './library/is-composing.js';
import submitForm from './library/submit-form.js';

/**
 * A text input that turns what's typed into tags, with no visual styles. It's
 * for values with no list to pick from, such as keywords or email addresses.
 * When there is a list, use Combobox with `multiple`, whose tags work the same
 * way.
 *
 * Enter adds what's typed as a tag, and so does typing `delimiter`, a comma
 * unless it's changed, so "red, green, blue" pasted in is three tags. What's
 * typed is trimmed, and text that's empty, or a tag already there, adds
 * nothing. With `max`, no more are added once there are that many, and what
 * didn't fit is left in the input. When focus leaves, what's typed is added
 * too, so it isn't lost on a submit.
 *
 * Each tag is a `<button>` before the input that removes it. Backspace in an
 * empty input removes the last, and Left at the start of the input moves focus
 * to the tags, where Left and Right move between them and Backspace, Delete,
 * Enter and Space remove one. In a right-to-left page, Left and Right swap.
 * They aren't Tab stops, so Tab still leaves in one press. Enter in an empty
 * input submits the form, as it does in a native one.
 *
 * `values` lists the tags in the order they were added, and each is submitted
 * as its own entry, the way a `<select multiple>` submits them. The `value`
 * attribute is the initial tags separated by commas, as on an
 * `<input type="email" multiple>`, and the `value` property is the current
 * ones, joined by commas. "input" and "change" are dispatched together when a
 * tag is added or removed, rather than on every keystroke.
 *
 * `readonly` shows the tags without letting the user change them: the input
 * can't be typed in, and the tags are text rather than buttons. It's still
 * focused, read and submitted, where `disabled` leaves it out of the form, and
 * never invalid.
 *
 * Style it through its parts and through `:state(disabled)`, `:state(empty)`
 * when it has no tags, `:state(error)`, `:state(full)` when it has `max` tags,
 * `:state(readonly)` and `:state(required)`.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {string} [delimiter=','] - Typed or pasted, adds what's before it as a tag. Only Enter does when it's empty.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {number} [max] - The most tags the user can add. A `values` set with more keeps them all.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {string} [placeholder] - Shown while it's empty, as a native input's `placeholder`. It's a hint, not a label.
 * @attr {boolean} [readonly=false] - Shows the tags without letting the user add or remove any. It's still focusable and submitted, and never invalid, as a native read-only input isn't.
 * @attr {boolean} [required=false] - Makes it invalid while it has no value, as `required` does a native control.
 * @attr {string} [value=''] - The tags, separated by commas, each trimmed. Like a native input, the attribute is the default value and the property is the current one. Use `values` for tags with commas in them.
 *
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart description - Text about the input, and its validity message when it has one
 * @csspart input - The input
 * @csspart label - The label
 * @csspart tag - A tag's button, which removes it
 * @csspart tags - The tags
 * @csspart validity-message - The validity message, which says why the value is invalid
 *
 * @cssstate disabled - While it's disabled.
 * @cssstate empty - While it has no tags.
 * @cssstate error - While it's invalid and its validity message shows, which is once its validity is reported, as when its form is submitted.
 * @cssstate full - While it has `max` tags.
 * @cssstate readonly - While it's read-only.
 * @cssstate required - While it's required, for styles such as an asterisk.
 *
 * @fires {Event} change - When the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} input - As the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} invalid - When a check finds its value invalid, as a native control's does. Cancel it to leave the validity message unshown, after a blur, a submit or `reportValidity()`, and focus where it is.
 *
 * @prop {(text: string) => string} addedLabel - What screenreaders are told when a tag is added, from the tag. The tag and "added" in English when unset.
 * @prop {string} defaultValue - The value it starts with, and goes back to when its form resets. It's the `value` attribute, as a native input's `defaultValue` is, so setting it sets the attribute, and `value` with it.
 *
 * @readonly
 * @prop {HTMLFormElement | null} form - The form it belongs to, or `null`.
 *
 * @readonly
 * @prop {NodeList} labels - The `<label>` elements associated with it, as a native control's `labels`: each `<label for>` that names its `id`, and a `<label>` around it.
 *
 * @prop {(text: string) => string} removeLabel - Names each tag's button, which shows only the tag, from the tag. "Remove" and the tag in English when unset.
 * @prop {(text: string) => string} removedLabel - What screenreaders are told when a tag is removed, from the tag. The tag and "removed" in English when unset.
 *
 * @readonly
 * @prop {string} validationMessage - What's wrong, as the validity message says it: the message given to `setCustomValidity()` or `setValidity()`, or else the browser's own. Empty while it's valid.
 *
 * @readonly
 * @prop {ValidityState} validity - Its `ValidityState`, as a native control's.
 *
 * @prop {string[]} values - Every tag, in the order they were added.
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
export default class TagsInput extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  @property({ reflect: true })
  @required
  label?: string;

  /**
   * Typed or pasted, adds what's before it as a tag. Only Enter does when
   * it's empty.
   */
  @property({ reflect: true, useDefault: true })
  delimiter = ',';

  @property({ reflect: true, type: Boolean })
  disabled = false;

  @property({ attribute: 'hide-label', reflect: true, type: Boolean })
  hideLabel = false;

  /**
   * The most tags the user can add. A `values` set with more keeps them all.
   */
  @property({ reflect: true, type: Number })
  max?: number;

  @property({ reflect: true, useDefault: true })
  name = '';

  @property({ reflect: true })
  placeholder?: string;

  /**
   * Shows the tags without letting the user add or remove any. It's still
   * focusable and submitted, and never invalid, as a native read-only input
   * isn't.
   */
  @property({ reflect: true, type: Boolean })
  readonly = false;

  /**
   * Names each tag's button, which shows only the tag, from the tag. "Remove"
   * and the tag in English when unset.
   */
  @property({ attribute: false })
  removeLabel: (text: string) => string = (text) =>
    this.#strings.value.tagsInputRemove(text);

  /**
   * What screenreaders are told when a tag is removed, from the tag. The tag
   * and "removed" in English when unset.
   */
  @property({ attribute: false })
  removedLabel: (text: string) => string = (text) =>
    this.#strings.value.tagsInputRemoved(text);

  /**
   * What screenreaders are told when a tag is added, from the tag. The tag
   * and "added" in English when unset.
   */
  @property({ attribute: false })
  addedLabel: (text: string) => string = (text) =>
    this.#strings.value.tagsInputAdded(text);

  @property({ reflect: true, type: Boolean })
  required = false;

  /**
   * The tags, separated by commas, each trimmed. Like a native input, the
   * attribute is the default value and the property is the current one. Use
   * `values` for tags with commas in them.
   *
   * @default ''
   */
  @property()
  get value(): string {
    return this.values.join(',');
  }

  set value(value: string) {
    this.values = split(value, ',');
  }

  /**
   * Every tag, in the order they were added.
   *
   * @default []
   */
  @property({ attribute: false })
  get values(): string[] {
    return this.#values;
  }

  set values(values: string[]) {
    const old = this.#values;
    this.#values = values;
    this.requestUpdate('values', old);
  }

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
    this.#clearText();
    this.resetValidityFeedback();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    this.values =
      state instanceof FormData
        ? state
            .getAll(this.name)
            .filter((value): value is string => typeof value === 'string')
        : [];
  }

  override render() {
    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    return html`<label for="input" id="label" part="label">
        <!-- The label -->
        ${this.label}
      </label>

      ${this.#renderTags()}

      <input
        aria-describedby="values description"
        aria-invalid=${this.#isShowValidationFeedback ? 'true' : 'false'}
        aria-readonly=${this.readonly ? 'true' : 'false'}
        aria-required=${this.required ? 'true' : 'false'}
        autocomplete="off"
        data-test="input"
        id="input"
        part="input"
        placeholder=${ifDefined(this.placeholder)}
        type="text"
        ?disabled=${this.#isDisabled}
        ?readonly=${this.readonly}
        @blur=${this.#onInputBlur}
        @change=${this.#onInputChange}
        @input=${this.#onInputInput}
        @keydown=${this.#onInputKeydown}
        ${ref(this.#inputElementRef)}
      />

      <div id="description" part="description">
        <!-- Text about the input, and its validity message when it has one -->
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

  override updated() {
    this.#setState('disabled', this.#isDisabled);
    this.#setState('empty', this.values.length === 0);
    this.#setState('full', this.#isFull);
    this.#setState('readonly', this.readonly);
    this.#setState('required', this.required);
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

  #strings = new StringsController(this, tagsInputStrings);

  #tags = new TagsController(this, {
    input: () => this.#inputElementRef.value,
    isDisabled: () => this.#isDisabled,
    isReadonly: () => this.readonly,
    label: (text) => this.removeLabel(text),
    onBlur: (event) => {
      this.#onBlur(event);
    },
    onRemove: (index) => {
      this.#remove(index);
    },
  });

  #values: string[] = [];

  // What a validation message is anchored to, so reporting validity takes
  // focus somewhere sensible.
  get #anchor() {
    return this.#inputElementRef.value;
  }

  get #isDisabled() {
    return this.disabled || this.isFormDisabled;
  }

  get #isFull() {
    return this.max !== undefined && this.values.length >= this.max;
  }

  get #isShowValidationFeedback() {
    return (
      !this.#isDisabled &&
      !this.validity.valid &&
      this.hasReportedValidityOrSubmitted
    );
  }

  // What's in the input, which is only read once there's an input to read.
  get #text() {
    /* v8 ignore next */
    return this.#inputElementRef.value?.value ?? '';
  }

  set #text(text: string) {
    const input = this.#inputElementRef.value;

    /* v8 ignore next 3 */
    if (!input) {
      return;
    }

    input.value = text;
  }

  #onInputBlur = (event: FocusEvent) => {
    this.#onBlur(event);
  };

  // "change" doesn't compose and never leaves the shadow root, but it's
  // stopped anyway so it's plain that the host's own is the only one.
  #onInputChange = (event: Event) => {
    event.stopPropagation();
  };

  #onInputInput = (event: Event) => {
    // "input" composes, so it's stopped or it would escape the shadow root.
    // The host's own is dispatched when a tag is added or removed, not on
    // every keystroke.
    event.stopPropagation();

    if (this.delimiter === '' || !this.#text.includes(this.delimiter)) {
      return;
    }

    // What's after the last delimiter is still being typed, so it's left in
    // the input rather than added.
    const pieces = this.#text.split(this.delimiter);
    const typing = pieces.pop();

    this.#add(pieces.join(this.delimiter), typing);
  };

  #onInputKeydown = (event: KeyboardEvent) => {
    // Enter, Escape and the arrows belong to an input method while it's
    // composing.
    if (isComposing(event)) {
      return;
    }

    if (event.key === 'Enter') {
      // A native input submits its form on Enter. This one's in the shadow
      // root, so it has no form, and the host's is submitted for it. Not
      // while there's something to add, so a form isn't submitted part-way
      // through.
      if (this.#text.trim() === '') {
        submitForm(this.form);

        return;
      }

      event.preventDefault();
      this.#add(this.#text);

      return;
    }

    // Left alone when there's nothing to clear, so a Dialog or Drawer around
    // it still closes.
    if (event.key === 'Escape' && this.#text !== '') {
      event.preventDefault();
      this.#clearText();

      return;
    }

    if (event.key === 'Backspace' && this.#text === '') {
      if (this.values.length > 0 && !this.readonly) {
        event.preventDefault();
        this.#remove(this.values.length - 1);
      }

      return;
    }

    const input = this.#inputElementRef.value;
    const isAtStart = input?.selectionStart === 0 && input.selectionEnd === 0;

    // Not with a modifier, as Alt and Left are the browser's Back.
    if (
      event.key === this.#tags.backKey &&
      !(event.altKey || event.ctrlKey || event.metaKey) &&
      isAtStart &&
      this.#tags.focusLast()
    ) {
      event.preventDefault();
    }
  };

  // Adds each tag in `text` that's new and fits, and leaves in the input what
  // didn't fit, followed by what's still being typed.
  #add(text: string, typing?: string) {
    const values = [...this.values];
    const unadded: string[] = [];

    for (const tag of split(text, this.delimiter)) {
      if (values.includes(tag)) {
        continue;
      }

      if (this.max !== undefined && values.length >= this.max) {
        unadded.push(tag);
      } else {
        values.push(tag);

        // The input empties and a tag appears, and nothing else says so.
        announce(this.addedLabel(tag), { source: this });
      }
    }

    this.#text = [...unadded, ...(typing === undefined ? [] : [typing])].join(
      this.delimiter,
    );

    this.#setValues(values);
  }

  #clearText() {
    this.#text = '';
  }

  // Only when focus leaves the input and its tags. Moving between them is
  // still being in it, and leaves what's typed where it is.
  #onBlur(event: FocusEvent) {
    const isInside =
      event.relatedTarget instanceof Node &&
      this.renderRoot.contains(event.relatedTarget);

    if (isInside) {
      return;
    }

    // So what's typed isn't lost when the form is submitted by a click.
    this.#add(this.#text);

    this.isBlurring = true;
    this.reportValidity();
    this.isBlurring = false;
  }

  // Focus stays where it is, or moves to the next tag, so nothing else says
  // the tag is gone.
  #remove(index: number) {
    const removed = this.values[index];

    this.#setValues(this.values.filter((_, other) => other !== index));

    if (removed !== undefined) {
      announce(this.removedLabel(removed), { source: this });
    }
  }

  #renderTags() {
    // The input is described by the tags' text rather than by the tags, whose
    // names each start with "Remove". A `hidden` element can still describe
    // one.
    return html`<span hidden id="values">${this.values.join(', ')}</span>

      <div part="tags">
        <!--
          The tags
          @part tag - A tag's button, which removes it
        -->
        ${this.#tags.render(this.values.map((value) => ({ text: value, value })))}
      </div>`;
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // Tags the user added or removed, with the events a native control
  // dispatches.
  #setValues(values: string[]) {
    if (values.length === this.values.length) {
      return;
    }

    this.values = values;

    // Now rather than on the next render, so a form submitted straight after,
    // by Enter, sees it.
    this.#updateFormValue();
    this.#updateValidity();

    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  #updateFormValue() {
    if (this.#isDisabled || this.name === '') {
      this.#internals.setFormValue(null);

      return;
    }

    // One entry per tag, the way a native `<select multiple>` submits.
    const data = new FormData();

    for (const value of this.values) {
      data.append(this.name, value);
    }

    this.#internals.setFormValue(data);
  }

  #updateValidity() {
    // The consumer owns validity once they've set it themselves.
    if (this.#hasCustomValidity) {
      return;
    }

    const customError = Boolean(this.validityMessage);

    const valueMissing =
      this.required && !this.readonly && this.values.length === 0;

    // A message from `setCustomValidity()` is kept until it's cleared, however
    // the tags change.
    if (customError || valueMissing) {
      this.#internals.setValidity(
        { customError, valueMissing },
        browserValidationMessage('fill'),
        this.#anchor,
      );

      return;
    }

    this.#internals.setValidity({});
  }
}

// Each piece of `value` between delimiters, trimmed, leaving out the empty
// ones and repeats.
// Nothing is no tags, as when a framework sets `undefined` or an attribute's
// removed.
function split(value: string | null | undefined, delimiter: string) {
  const text = value ?? '';
  const pieces = delimiter === '' ? [text] : text.split(delimiter);

  return [...new Set(pieces.map((piece) => piece.trim()).filter(Boolean))];
}
