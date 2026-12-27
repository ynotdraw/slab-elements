import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { when } from 'lit/directives/when.js';
import LitElement from './library/lit-element.js';
import { MutationObserver } from './library/browser-classes.js';
import slab from './library/version.js';
import handleLabelClicks from './library/label-click.js';
import assertSlot from './library/assert-slot.js';
import isFormCheckingValidity from './library/is-form-checking-validity.js';
import {
  isInvalidCancelled,
  preventValidationBubble,
} from './library/validation-bubble.js';
import required from './library/required.js';
import Listbox from './listbox.class.js';
import Option from './option.class.js';
import styles from './transfer-list.styles.js';
import afterReflection from './library/after-reflection.js';
import announce from './library/announce.js';
import browserValidationMessage from './library/browser-validation-message.js';
import StringsController, { transferListStrings } from './library/strings.js';

type Side = 'source' | 'target';

// `aria-disabled` rather than `disabled` while there's nothing to move, so the
// button the user just pressed keeps focus once it has nothing left to move. A
// disabled button would drop it to the page.
function ariaDisabled(options: Option[]) {
  return options.length === 0 ? 'true' : 'false';
}

/**
 * Two Listboxes with buttons between them that move Options from one to the
 * other, with no visual styles. The Options in the target Listbox are what's
 * chosen, so it's one form control: its `values` are theirs, and they're
 * submitted under its `name`, as a `<select multiple>`'s selected options are.
 *
 * Selecting an Option in either Listbox only marks it to be moved. Add moves
 * the selected Options from `source` to `target`, and Remove moves them back.
 * Add all and Remove all move every enabled Option that's shown, so with an
 * Autocomplete in place of a Listbox, they move the ones its filter leaves.
 * Double-clicking an Option moves it too. An Option keeps its place among the
 * others wherever it goes, so one moved back lands where it started. A
 * disabled Option stays where it is, and counts toward the value when it's in
 * `target`.
 *
 * Listboxes are found by class rather than by tag name, so an Autocomplete,
 * or your subclass of Listbox, can be either one. Give each its own `label`,
 * which is what the move is announced with, and `multiple`, so more than one
 * Option can be moved at a time. They don't need a `name`, since the Transfer
 * List is the one submitted.
 *
 * Moving Options dispatches "input" and "change", as a native control does
 * when the user changes its value. The Listboxes' own "input" and "change",
 * which are about what's selected in them, are stopped at the Transfer List,
 * so a listener above it hears only its own. A button with nothing to move is
 * `aria-disabled` rather than disabled, so focus stays on it after a move.
 *
 * Style it through its parts and through `:state(disabled)`, `:state(error)`,
 * and `:state(required)`, and a button with nothing to move through the lack
 * of `:state(can-add)`, `:state(can-add-all)`, `:state(can-remove)` or
 * `:state(can-remove-all)`. How the Listboxes and buttons are laid out is
 * left to its styles.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {string} [add-all-label] - The Add all button's text and so its accessible name, which it stays when an icon is slotted into `add-all-icon`. "Add all" in English when unset.
 * @attr {string} [add-label] - The Add button's text and so its accessible name, which it stays when an icon is slotted into `add-icon`. "Add" in English when unset.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {string} [remove-all-label] - The Remove all button's text and so its accessible name, which it stays when an icon is slotted into `remove-all-icon`. "Remove all" in English when unset.
 * @attr {string} [remove-label] - The Remove button's text and so its accessible name, which it stays when an icon is slotted into `remove-icon`. "Remove" in English when unset.
 * @attr {boolean} [required=false] - Makes it invalid while it has no value, as `required` does a native control.
 * @attr {string} [value=''] - The value of the first Option in `target`. Setting it moves the Option with that value to `target`, and every other back to `source`. Not reflected, to match a native control.
 *
 * @slot {Element} [add-all-icon] - An icon to show in the Add all button in place of its text, such as an SVG. The button is still named by its add-all-label.
 * @slot {Element} [add-icon] - An icon to show in the Add button in place of its text, such as an SVG. The button is still named by its add-label.
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element} [remove-all-icon] - An icon to show in the Remove all button in place of its text, such as an SVG. The button is still named by its remove-all-label.
 * @slot {Element} [remove-icon] - An icon to show in the Remove button in place of its text, such as an SVG. The button is still named by its remove-label.
 * @slot {Listbox} [source] - The Listbox of Options to choose from.
 * @slot {Listbox} [target] - The Listbox of Options that are chosen, which are its value.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart actions - Around the buttons, between the Listboxes
 * @csspart add - The button that moves the selected Options to the target Listbox
 * @csspart add-all - The button that moves every Option to the target Listbox
 * @csspart description - Text about it, and its validity message when it has one
 * @csspart group - The Listboxes and the buttons
 * @csspart label - The label
 * @csspart remove - The button that moves the selected Options back to the source Listbox
 * @csspart remove-all - The button that moves every Option back to the source Listbox
 * @csspart validity-message - The validity message, which says why the value is invalid
 *
 * @cssstate can-add - While Add has Options to move, which are the selected and enabled ones in `source`.
 * @cssstate can-add-all - While Add all has Options to move, which are the enabled and shown ones in `source`.
 * @cssstate can-remove - While Remove has Options to move, which are the selected and enabled ones in `target`.
 * @cssstate can-remove-all - While Remove all has Options to move, which are the enabled and shown ones in `target`.
 * @cssstate disabled - While it's disabled.
 * @cssstate error - While it's invalid and its validity message shows, which is once its validity is reported, as when its form is submitted.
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
 * @prop {(texts: string[], list: string) => string} movedLabel - What screenreaders are told once Options are moved, from the moved Options' text and the label of the Listbox they moved to. "Basil moved to Chosen", or "3 items moved to Chosen", in English when unset.
 *
 * @readonly
 * @prop {Listbox | null} source - The Listbox in the `source` slot, or `null`.
 *
 * @readonly
 * @prop {Listbox | null} target - The Listbox in the `target` slot, or `null`.
 *
 * @readonly
 * @prop {string} validationMessage - What's wrong, as the validity message says it: the message given to `setCustomValidity()` or `setValidity()`, or else the browser's own. Empty while it's valid.
 *
 * @readonly
 * @prop {ValidityState} validity - Its `ValidityState`, as a native control's.
 *
 * @prop {string[]} values - The value of every Option in `target`, in order. Setting it moves the Options with those values to `target`, and every other back to `source`.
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
export default class TransferList extends LitElement {
  static formAssociated = true;

  @property({ reflect: true })
  @required
  label?: string;

  /**
   * The Add all button's text and so its accessible name, which it stays when
   * an icon is slotted into `add-all-icon`. "Add all" in English when unset.
   */
  @property({ attribute: 'add-all-label', reflect: true })
  addAllLabel?: string;

  /**
   * The Add button's text and so its accessible name, which it stays when an
   * icon is slotted into `add-icon`. "Add" in English when unset.
   */
  @property({ attribute: 'add-label', reflect: true })
  addLabel?: string;

  @property({ reflect: true, type: Boolean })
  disabled = false;

  @property({ attribute: 'hide-label', reflect: true, type: Boolean })
  hideLabel = false;

  @property({ reflect: true, useDefault: true })
  name = '';

  /**
   * The Remove all button's text and so its accessible name, which it stays
   * when an icon is slotted into `remove-all-icon`. "Remove all" in English
   * when unset.
   */
  @property({ attribute: 'remove-all-label', reflect: true })
  removeAllLabel?: string;

  /**
   * The Remove button's text and so its accessible name, which it stays when
   * an icon is slotted into `remove-icon`. "Remove" in English when unset.
   */
  @property({ attribute: 'remove-label', reflect: true })
  removeLabel?: string;

  @property({ reflect: true, type: Boolean })
  required = false;

  /**
   * The value of the first Option in `target`. Setting it moves the Option
   * with that value to `target`, and every other back to `source`. Not
   * reflected, to match a native control.
   *
   * @default ''
   */
  @property()
  get value(): string {
    return this.values.at(0) ?? '';
  }

  set value(value: string) {
    this.values = value === '' ? [] : [value];
  }

  @property({ attribute: 'custom-validity' })
  customValidity?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * What screenreaders are told once Options are moved, from the moved
   * Options' text and the label of the Listbox they moved to. "Basil moved to
   * Chosen", or "3 items moved to Chosen", in English when unset.
   */
  @property({ attribute: false })
  movedLabel: (texts: string[], list: string) => string = (texts, list) =>
    this.#strings.value.transferListMoved(texts, list);

  get form(): HTMLFormElement | null {
    return this.#internals.form;
  }

  get labels(): NodeList {
    return this.#internals.labels;
  }

  /**
   * The Listbox in the `source` slot, or `null`.
   */
  get source(): Listbox | null {
    return this.#listbox('source');
  }

  /**
   * The Listbox in the `target` slot, or `null`.
   */
  get target(): Listbox | null {
    return this.#listbox('target');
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
   * The value of every Option in `target`, in order. Setting it moves the
   * Options with those values to `target`, and every other back to `source`.
   *
   * @default []
   */
  @property({ attribute: false })
  get values(): string[] {
    return this.#optionsIn(this.target).map(({ value }) => value);
  }

  set values(values: string[]) {
    const { source, target } = this;

    // Before the Listboxes are slotted, there's nothing to move yet. It's done
    // once they are.
    if (!source || !target) {
      this.#pendingValues = values;

      return;
    }

    this.#pendingValues = undefined;

    this.#remember();

    for (const option of this.#optionsIn(source)) {
      // An empty value means "no value", so it never matches.
      if (option.value !== '' && values.includes(option.value)) {
        this.#place(option, target);
      }
    }

    for (const option of this.#optionsIn(target)) {
      if (option.value !== '' && !values.includes(option.value)) {
        this.#place(option, source);
      }
    }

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

  override connectedCallback() {
    super.connectedCallback();

    // Options added, removed or filtered out change what can be moved, and
    // added or removed from `target` change the value. None of them dispatch
    // anything the Transfer List hears.
    this.#observer.observe(this, {
      attributeFilter: ['hidden'],
      attributes: true,
      childList: true,
      subtree: true,
    });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer.disconnect();
  }

  override focus(options?: FocusOptions) {
    this.source?.focus(options);
  }

  formDisabledCallback(isDisabled: boolean): void {
    afterReflection(() => {
      this.isFormDisabled = isDisabled;
    });
  }

  formResetCallback(): void {
    for (const [option, side] of this.#initialSides) {
      const listbox = this.#listbox(side);

      // Only an Option that's still in it. One that's been removed from the
      // page stays removed.
      if (
        listbox &&
        !listbox.contains(option) &&
        (this.source?.contains(option) || this.target?.contains(option))
      ) {
        this.#place(option, listbox);
      }
    }

    this.requestUpdate();
    this.resetValidityFeedback();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') {
      this.values = [state];
    } else if (state instanceof FormData) {
      this.values = state
        .getAll(this.name)
        .filter((value): value is string => typeof value === 'string');
    } else {
      this.values = [];
    }
  }

  override render() {
    const { source, target } = this;
    const isDisabled = this.#isDisabled;

    const addLabel = this.addLabel ?? this.#strings.value.transferListAdd;

    const addAllLabel =
      this.addAllLabel ?? this.#strings.value.transferListAddAll;

    const removeLabel =
      this.removeLabel ?? this.#strings.value.transferListRemove;

    const removeAllLabel =
      this.removeAllLabel ?? this.#strings.value.transferListRemoveAll;

    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    return html`<span id="label" part="label">
        <!-- The label -->
        ${this.label}
      </span>

      <div
        aria-describedby="description"
        aria-labelledby="label"
        part="group"
        role="group"
      >
        <slot
          name="source"
          @slotchange=${this.#onSlotChange}
          ${assertSlot([Listbox])}
        >
          <!--
            The Listbox of Options to choose from.
            @type {Listbox}
          -->
        </slot>

        <div part="actions">
          <!-- Around the buttons, between the Listboxes -->
          <button
            aria-disabled=${ariaDisabled(this.#movable(source, false))}
            aria-label=${addLabel}
            part="add"
            type="button"
            ?disabled=${isDisabled}
            @click=${this.#onAddClick}
          >
            <!-- The button that moves the selected Options to the target Listbox -->
            <slot name="add-icon">
              <!--
                An icon to show in the Add button in place of its text, such as an SVG. The button is still named by its add-label.
                @type {Element}
              -->
              ${addLabel}
            </slot>
          </button>

          <button
            aria-disabled=${ariaDisabled(this.#movable(source, true))}
            aria-label=${addAllLabel}
            part="add-all"
            type="button"
            ?disabled=${isDisabled}
            @click=${this.#onAddAllClick}
          >
            <!-- The button that moves every Option to the target Listbox -->
            <slot name="add-all-icon">
              <!--
                An icon to show in the Add all button in place of its text, such as an SVG. The button is still named by its add-all-label.
                @type {Element}
              -->
              ${addAllLabel}
            </slot>
          </button>

          <button
            aria-disabled=${ariaDisabled(this.#movable(target, false))}
            aria-label=${removeLabel}
            part="remove"
            type="button"
            ?disabled=${isDisabled}
            @click=${this.#onRemoveClick}
          >
            <!-- The button that moves the selected Options back to the source Listbox -->
            <slot name="remove-icon">
              <!--
                An icon to show in the Remove button in place of its text, such as an SVG. The button is still named by its remove-label.
                @type {Element}
              -->
              ${removeLabel}
            </slot>
          </button>

          <button
            aria-disabled=${ariaDisabled(this.#movable(target, true))}
            aria-label=${removeAllLabel}
            part="remove-all"
            type="button"
            ?disabled=${isDisabled}
            @click=${this.#onRemoveAllClick}
          >
            <!-- The button that moves every Option back to the source Listbox -->
            <slot name="remove-all-icon">
              <!--
                An icon to show in the Remove all button in place of its text, such as an SVG. The button is still named by its remove-all-label.
                @type {Element}
              -->
              ${removeAllLabel}
            </slot>
          </button>
        </div>

        <slot
          name="target"
          @slotchange=${this.#onSlotChange}
          ${assertSlot([Listbox])}
        >
          <!--
            The Listbox of Options that are chosen, which are its value.
            @type {Listbox}
          -->
        </slot>
      </div>

      <div id="description" part="description">
        <!-- Text about it, and its validity message when it has one -->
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

  // So its form data and validity are current as soon as Options move, as a
  // native control's are, rather than an update later.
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

  // Untyped because `isFormDisabled` is private, and `PropertyValues<this>`
  // only knows public keys.
  override updated(changes: PropertyValues) {
    if (changes.has('disabled') || changes.has('isFormDisabled')) {
      this.#setState('disabled', this.#isDisabled);

      // Only pushed down when it's disabled, or when it has actually changed.
      // Otherwise the first update, where there's no previous value, would
      // enable a Listbox that disabled itself.
      const isChange =
        changes.get('disabled') !== undefined ||
        changes.get('isFormDisabled') !== undefined;

      if (this.#isDisabled || isChange) {
        for (const listbox of [this.source, this.target]) {
          if (listbox) {
            listbox.disabled = this.#isDisabled;
          }
        }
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

    const { source, target } = this;
    this.#setState('can-add', this.#movable(source, false).length > 0);
    this.#setState('can-add-all', this.#movable(source, true).length > 0);
    this.#setState('can-remove', this.#movable(target, false).length > 0);
    this.#setState('can-remove-all', this.#movable(target, true).length > 0);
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

    // Options dispatch these as they're selected, disabled, given a value or
    // defined, which changes what the buttons can move and the value.
    for (const type of [
      'private-connected',
      'private-disabled-change',
      'private-selected-change',
      'private-value-change',
    ]) {
      this.addEventListener(type, this.#onOptionChange);
    }

    this.addEventListener('change', this.#onListboxInputOrChange);
    this.addEventListener('dblclick', this.#onDoubleClick);
    this.addEventListener('focusout', this.#onFocusOut);
    this.addEventListener('input', this.#onListboxInputOrChange);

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
        // one. Focus already inside it stays where it is.
        if (
          this.form?.querySelector(':invalid') === this &&
          !this.matches(':focus-within')
        ) {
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

  #hasCustomValidity = false;

  // Which Listbox each Option started in, for a form reset.
  #initialSides = new Map<Option, Side>();

  #internals: ElementInternals;

  #invalidEvent?: Event;

  #nextRank = 0;

  #observer = new MutationObserver(() => {
    this.#remember();
    this.requestUpdate();
  });

  // What `values` was set to before there were Listboxes to move Options
  // between.
  #pendingValues?: string[];

  // Each Option's place among all of them, in the order they were first
  // found, so a moved Option goes back between the ones it started between.
  #ranks = new WeakMap<Option, number>();

  #strings = new StringsController(this, transferListStrings);

  // What a validation message is anchored to, so reporting validity takes
  // focus somewhere sensible.
  get #anchor() {
    return this.source ?? undefined;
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

  #onAddAllClick = () => {
    this.#moveAll(this.source, this.target);
  };

  #onAddClick = () => {
    this.#moveSelected(this.source, this.target);
  };

  #onDoubleClick = (event: MouseEvent) => {
    const option = event
      .composedPath()
      .find((target): target is Option => target instanceof Option);

    if (!option || option.disabled) {
      return;
    }

    const { source, target } = this;
    this.#move([option], source?.contains(option) ? target : source);
  };

  #onFocusOut = (event: FocusEvent) => {
    const next = event.relatedTarget;

    // Validity is reported once the Transfer List as a whole has been left,
    // rather than as focus moves between its Listboxes and buttons.
    if (next instanceof Node && (next === this || this.contains(next))) {
      return;
    }

    this.isBlurring = true;
    this.reportValidity();
    this.isBlurring = false;
  };

  // The Listboxes' are about what's selected in them, which isn't the
  // Transfer List's value, so they stop here. Listeners on a Listbox itself
  // still hear them.
  #onListboxInputOrChange = (event: Event) => {
    const listbox = [this.source, this.target].find((listbox) => {
      return listbox === event.target;
    });

    if (listbox) {
      event.stopPropagation();

      // An Autocomplete filters its Options once it has updated.
      void listbox.updateComplete.then(() => {
        this.requestUpdate();
      });
    }
  };

  #onOptionChange = () => {
    this.#remember();
    this.requestUpdate();
  };

  #onRemoveAllClick = () => {
    this.#moveAll(this.target, this.source);
  };

  #onRemoveClick = () => {
    this.#moveSelected(this.target, this.source);
  };

  #onSlotChange = () => {
    // Set before there were Listboxes, such as when the browser restores the
    // page.
    if (this.#pendingValues) {
      this.values = this.#pendingValues;
    }

    // A Listbox defined after the Transfer List upgrades in place, which
    // isn't a change to the slot, so it's waited for. Until then it isn't a
    // Listbox, and its Options can't be found.
    for (const element of this.querySelectorAll(
      ':scope > [slot]:not(:defined)',
    )) {
      void customElements.whenDefined(element.localName).then(() => {
        this.#onSlotChange();
      });
    }

    this.#remember();

    // A Listbox slotted while the Transfer List is disabled is disabled too.
    if (this.#isDisabled) {
      for (const listbox of [this.source, this.target]) {
        if (listbox) {
          listbox.disabled = true;
        }
      }
    }

    this.requestUpdate();
  };

  #listbox(side: Side): Listbox | null {
    return (
      [...this.children].find((element): element is Listbox => {
        return element instanceof Listbox && element.slot === side;
      }) ?? null
    );
  }

  // Enabled and shown, and with `isAll` false, selected too.
  #movable(listbox: Listbox | null, isAll: boolean): Option[] {
    return this.#optionsIn(listbox).filter((option) => {
      return !option.disabled && !option.hidden && (isAll || option.selected);
    });
  }

  #move(options: Option[], to: Listbox | null) {
    if (!to || options.length === 0 || this.#isDisabled) {
      return;
    }

    this.#remember();

    for (const option of options) {
      // Selected only marks an Option to be moved, so it's done with once
      // it has been.
      option.selected = false;
      this.#place(option, to);
    }

    this.requestUpdate();

    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));

    announce(
      this.movedLabel(
        options.map(({ text }) => text),
        String(to.label),
      ),
      { source: this },
    );
  }

  #moveAll(from: Listbox | null, to: Listbox | null) {
    this.#move(this.#movable(from, true), to);
  }

  #moveSelected(from: Listbox | null, to: Listbox | null) {
    this.#move(this.#movable(from, false), to);
  }

  // Found in the Listbox's children rather than read from its `options`,
  // which it updates only once it hears its slot change, so they're current
  // as soon as an Option moves.
  #optionsIn(listbox: Listbox | null): Option[] {
    if (!listbox) {
      return [];
    }

    return [...listbox.querySelectorAll('*')].filter(
      (element): element is Option => element instanceof Option,
    );
  }

  // Into `listbox`, before the first Option there that started after it.
  #place(option: Option, listbox: Listbox) {
    // Every Option is ranked before it's placed.
    const rank = Number(this.#ranks.get(option));

    const next = this.#optionsIn(listbox).find((other) => {
      return other !== option && Number(this.#ranks.get(other)) > rank;
    });

    if (next) {
      next.before(option);
    } else {
      listbox.append(option);
    }
  }

  // Ranks and initial sides for Options not seen before, in the order they
  // appear, `source` first.
  #remember() {
    for (const side of ['source', 'target'] as const) {
      for (const option of this.#optionsIn(this.#listbox(side))) {
        if (!this.#ranks.has(option)) {
          this.#ranks.set(option, this.#nextRank);
          this.#nextRank += 1;
          this.#initialSides.set(option, side);
        }
      }
    }
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  #updateFormValue() {
    // Options with no value count toward it, but have nothing to submit.
    const values = this.values.filter((value) => value !== '');

    if (this.name === '' || this.#isDisabled) {
      this.#internals.setFormValue(null);

      return;
    }

    // One entry per value, the way a `<select multiple>` submits, rather than
    // one entry holding all of them.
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

    if (this.required && this.values.length === 0) {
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
