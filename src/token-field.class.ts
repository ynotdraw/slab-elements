import {
  html,
  nothing,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { when } from 'lit/directives/when.js';
import { styleMap } from 'lit/directives/style-map.js';
import LitElement from './library/lit-element.js';
import popupPosition, {
  type PopupAlign,
  type PopupPlacement,
} from './library/popup-position.js';
import slab from './library/version.js';
import AriaForwarding from './library/aria-forwarding.js';
import handleLabelClicks from './library/label-click.js';
import StringsController, { tokenFieldStrings } from './library/strings.js';
import assertSlot from './library/assert-slot.js';
import afterReflection from './library/after-reflection.js';
import OptionsController from './library/options-controller.js';
import isFormCheckingValidity from './library/is-form-checking-validity.js';
import {
  isInvalidCancelled,
  preventValidationBubble,
} from './library/validation-bubble.js';
import required from './library/required.js';
import announce from './library/announce.js';
import isComposing from './library/is-composing.js';
import Option from './option.class.js';
import OptionGroup from './option-group.class.js';
import styles from './token-field.styles.js';

/**
 * A token in a Token Field's text, such as a mention: the text it shows, where
 * that text starts, and the value it stands for, such as a user's id.
 */
export interface TokenFieldToken {
  /**
   * Where its text starts in the Token Field's `value`, counted in UTF-16 code
   * units, as `selectionStart` is.
   */
  start: number;

  /**
   * What it shows, which is part of the Token Field's `value`.
   */
  text: string;

  /**
   * What it stands for, such as a user's id. Submitted under `token-name`.
   */
  value: string;
}

// Holds open the empty last line the mirror would otherwise collapse.
const zeroWidthSpace = '\u{200B}';

// What comes before a trigger for it to start a search: the start of the text,
// a space or a line break, or an opening bracket or quote. So the "@" in an
// email address doesn't.
const beforeTrigger = /^$|[\s"'([{]/u;

// What `#updateFormValue()` saves as its state, for the browser to give back
// when it restores the page. Anything else, such as autofill, is plain text.
function parse(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    // Not JSON, so not what it saved.
    return undefined;
  }
}

function savedState(
  state: string,
): { tokens: TokenFieldToken[]; value: string } | undefined {
  const saved = parse(state) as
    { tokens?: unknown; value?: unknown } | null | undefined;

  return typeof saved?.value === 'string' && Array.isArray(saved.tokens)
    ? { tokens: saved.tokens as TokenFieldToken[], value: saved.value }
    : undefined;
}

/**
 * A textarea whose text can hold tokens, such as
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {PopupAlign} [align='start'] - How it lines up with the query: by their start edges, their centers, or their end edges. "start" is the left in a left-to-right page and the right in a right-to-left one.
 * @attr {boolean} [busy=false] - More Options are loading. A screenreader waits until it's unset, as `aria-busy` says, and the `loading` slot shows. The listbox stays open while it's set, even with no Options yet.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {number} [maxlength] - The most characters the user can type, as a native input's `maxlength`.
 * @attr {number} [minlength] - The fewest characters a valid value has, as a native input's `minlength`.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {number} [offset=0] - How many pixels farther from the query the listbox sits, on top of any margin on `::part(listbox)`.
 * @attr {string} [placeholder] - Shown while it's empty, as a native input's `placeholder`. It's a hint, not a label.
 * @attr {Extract<PopupPlacement, 'bottom'|'top'>} [placement='bottom'] - The side of the query the listbox opens on, when there's room. It flips when there isn't.
 * @attr {boolean} [readonly=false] - Lets the user select the value but not change it, as `readonly` does a native input. The value is still submitted.
 * @attr {boolean} [required=false] - Makes it invalid while it has no value, as `required` does a native control.
 * @attr {number} [rows] - How many lines tall it is at least, as a native textarea's `rows`.
 * @attr {string} [token-name] - The name each token's value is submitted under, as its own entry. Tokens aren't submitted without it.
 * @attr {string} [triggers='@'] - The characters that start a search when typed, each on its own, such as "@/" for both "@" and "/".
 * @attr {string} [value=''] - The text, tokens and all. Like a native textarea's content, the attribute is the default value and the property is the current one. Setting it keeps the tokens whose text is still where it was.
 *
 * @slot {Option | OptionGroup}
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [loading] - Shown at the end while it's `busy`, such as a spinner or “Loading…”. It's hidden from the accessibility tree, where `aria-busy` says it's loading.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart description - Text about the field, and its validity message when it has one
 * @csspart field - The box around the text, which grows with it
 * @csspart highlights - The text again, behind the textarea, with each token in an element that can be styled. Hidden from the accessibility tree, where the textarea has the text already.
 * @csspart label - The label
 * @csspart listbox - The Options, in a popover under the query
 * @csspart loading - Around the `loading` slot, at the end while it's `busy`
 * @csspart query - The trigger and what's typed after it, behind their text, while a search is under way
 * @csspart textarea - The textarea, in front of its copy of the text
 * @csspart token - A token, behind its text
 * @csspart validity-message - The validity message, which says why the value is invalid
 *
 * @cssstate busy - While it's `busy`, loading more.
 * @cssstate disabled - While it's disabled.
 * @cssstate error - While it's invalid and its validity message shows, which is once its validity is reported, as when its form is submitted.
 * @cssstate open - While it's open.
 * @cssstate readonly - While it's read-only.
 * @cssstate required - While it's required, for styles such as an asterisk.
 *
 * @fires {Event} change - When the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} input - As the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} invalid - When a check finds its value invalid, as a native control's does. Cancel it to leave the validity message unshown, after a blur, a submit or `reportValidity()`, and focus where it is.
 * @fires {Event} search - As the user types after a trigger, when `query` changes, for loading the Options that match it, such as from a server. Setting `value` from code doesn't dispatch it.
 *
 * @prop {Option | null} activeOption - The Option the user is on, which Enter and Tab choose. It's pointed at rather than focused, so focus stays in the textarea.
 * @prop {(text: string) => string} addedLabel - What screenreaders are told when a token is added, from its text. The text and "added" in English when unset.
 * @prop {string} defaultValue - The value it starts with, and goes back to when its form resets. It's the `value` attribute, as a native input's `defaultValue` is, so setting it sets the attribute, and `value` with it.
 * @prop {(option: Option, query: string, trigger: string) => boolean} filter - Whether an Option matches what's been typed after the trigger. A case-insensitive substring of its text by default.
 *
 * @readonly
 * @prop {HTMLFormElement | null} form - The form it belongs to, or `null`.
 *
 * @readonly
 * @prop {NodeList} labels - The `<label>` elements associated with it, as a native control's `labels`: each `<label for>` that names its `id`, and a `<label>` around it.
 *
 * @readonly
 * @prop {Option[]} options - Its Options, in order.
 *
 * @readonly
 * @prop {string} query - What's been typed after the trigger, up to the caret, which `filter` is given. Empty while no search is under way.
 *
 * @prop {(text: string) => string} removedLabel - What screenreaders are told when Backspace or Delete removes a token, from its text. The text and "removed" in English when unset.
 * @prop {number} selectionEnd - Where the selection ends, or where the caret is when nothing is selected, as a native textarea's `selectionEnd` is.
 * @prop {number} selectionStart - Where the selection starts, or where the caret is when nothing is selected, as a native textarea's `selectionStart` is.
 * @prop {TokenFieldToken[]} tokens - The tokens in `value`, in the order they appear. Setting it keeps only those whose text is in `value` where they say it starts, and that don't overlap another.
 *
 * @readonly
 * @prop {string} trigger - Which of `triggers` started the search under way, such as "@". Empty while no search is under way.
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
 * @method insertToken - Puts a token in place of the selection, or at the caret, and moves the caret after it, for a token from somewhere other than the listbox, such as a toolbar button. `value` is the text unless it's given. Like a native textarea's `setRangeText()`, it dispatches no "input" or "change".
 * @param {string} text
 * @param {string} value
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
 * @method setSelectionRange - Selects part of its text, as a native input's `setSelectionRange()` does.
 * @param {number} start
 * @param {number} end
 * @param {'forward' | 'backward' | 'none'} [direction]
 *
 * @method setValidity - Sets its validity and message, as `ElementInternals.setValidity()` does, for checks of your own beyond `setCustomValidity()`.
 * @param {ValidityStateFlags} [flags]
 * @param {string} [message]
 */
export default class TokenField extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  @property({ reflect: true })
  @required
  label?: string;

  /**
   * More Options are loading. A screenreader waits until it's unset, as
   * `aria-busy` says, and the `loading` slot shows. The listbox stays open
   * while it's set, even with no Options yet.
   */
  @property({ reflect: true, type: Boolean })
  busy = false;

  @property({ reflect: true, type: Boolean })
  disabled = false;

  /**
   * Whether an Option matches what's been typed after the trigger. A
   * case-insensitive substring of its text by default.
   */
  @property({ attribute: false })
  filter: (option: Option, query: string, trigger: string) => boolean = (
    option,
    query,
  ) => {
    return option.text.toLowerCase().includes(query.toLowerCase());
  };

  @property({ attribute: 'hide-label', reflect: true, type: Boolean })
  hideLabel = false;

  @property({ reflect: true, type: Number })
  maxlength?: number;

  @property({ reflect: true, type: Number })
  minlength?: number;

  @property({ reflect: true, useDefault: true })
  name = '';

  @property({ reflect: true })
  placeholder?: string;

  /**
   * The side of the query the listbox opens on, when there's room. It flips
   * when there isn't.
   */
  @property({ reflect: true, useDefault: true })
  placement: Extract<PopupPlacement, 'bottom' | 'top'> = 'bottom';

  /**
   * How it lines up with the query: by their start edges, their centers, or
   * their end edges. "start" is the left in a left-to-right page and the
   * right in a right-to-left one.
   */
  @property({ reflect: true, useDefault: true })
  align: PopupAlign = 'start';

  /**
   * How many pixels farther from the query the listbox sits, on top of any
   * margin on `::part(listbox)`.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  offset = 0;

  @property({ reflect: true, type: Boolean })
  readonly = false;

  @property({ reflect: true, type: Boolean })
  required = false;

  @property({ reflect: true, type: Number })
  rows?: number;

  /**
   * The name each token's value is submitted under, as its own entry. Tokens
   * aren't submitted without it.
   */
  @property({ attribute: 'token-name', reflect: true })
  tokenName?: string;

  /**
   * The characters that start a search when typed, each on its own, such as
   * "@/" for both "@" and "/".
   */
  @property({ reflect: true, useDefault: true })
  triggers = '@';

  /**
   * What screenreaders are told when a token is added, from its text. The
   * text and "added" in English when unset.
   */
  @property({ attribute: false })
  addedLabel: (text: string) => string = (text) =>
    this.#strings.value.tokenFieldAdded(text);

  /**
   * What screenreaders are told when Backspace or Delete removes a token, from
   * its text. The text and "removed" in English when unset.
   */
  @property({ attribute: false })
  removedLabel: (text: string) => string = (text) =>
    this.#strings.value.tokenFieldRemoved(text);

  /**
   * The text, tokens and all. Like a native textarea's content, the attribute
   * is the default value and the property is the current one. Setting it keeps
   * the tokens whose text is still where it was.
   *
   * @default ''
   */
  @property()
  get value(): string {
    return this.#value;
  }

  set value(value: string) {
    const old = this.#value;

    // Nothing is an empty value, as when a framework sets `undefined` or the
    // attribute's removed. Line breaks are "\n", as in a native textarea's
    // `value`.
    this.#value = (value ?? '').replaceAll(/\r\n?/g, '\n');
    this.#tokens = this.#tokens.filter((token) => this.#isInPlace(token));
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
   * The tokens in `value`, in the order they appear. Setting it keeps only
   * those whose text is in `value` where they say it starts, and that don't
   * overlap another.
   *
   * @default []
   */
  @property({ attribute: false })
  get tokens(): TokenFieldToken[] {
    return this.#tokens.map((token) => ({ ...token }));
  }

  set tokens(tokens: TokenFieldToken[]) {
    const sorted = tokens
      .map(({ start, text, value }) => ({ start, text, value }))
      .toSorted((a, b) => a.start - b.start);

    const kept: TokenFieldToken[] = [];

    for (const token of sorted) {
      const previous = kept.at(-1);

      const isOverlapping =
        previous !== undefined &&
        previous.start + previous.text.length > token.start;

      if (token.text !== '' && !isOverlapping && this.#isInPlace(token)) {
        kept.push(token);
      }
    }

    this.#tokens = kept;
    this.requestUpdate();
  }

  @property({ attribute: 'custom-validity' })
  customValidity?: string;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  /**
   * The Option the user is on, which Enter and Tab choose. It's pointed at
   * rather than focused, so focus stays in the textarea.
   *
   * @default null
   */
  get activeOption(): Option | null {
    return this.#options.activeOption;
  }

  set activeOption(option: Option | null) {
    this.#options.activeOption = option;
  }

  get form(): HTMLFormElement | null {
    return this.#internals.form;
  }

  get labels(): NodeList {
    return this.#internals.labels;
  }

  // Those assigned to its default slot, for the same reasons as Listbox's.
  get options(): Option[] {
    return this.#options.options;
  }

  /**
   * What's been typed after the trigger, up to the caret, which `filter` is
   * given. Empty while no search is under way.
   */
  get query(): string {
    return this.#search?.query ?? '';
  }

  /**
   * Where the selection ends, or where the caret is when nothing is selected,
   * as a native textarea's `selectionEnd` is.
   *
   * @default 0
   */
  get selectionEnd(): number {
    return this.#selectionControl().selectionEnd;
  }

  set selectionEnd(value: number) {
    this.#selectionControl().selectionEnd = value;
  }

  /**
   * Where the selection starts, or where the caret is when nothing is selected,
   * as a native textarea's `selectionStart` is.
   *
   * @default 0
   */
  get selectionStart(): number {
    return this.#selectionControl().selectionStart;
  }

  set selectionStart(value: number) {
    this.#selectionControl().selectionStart = value;
  }

  /**
   * Which of `triggers` started the search under way, such as "@". Empty while
   * no search is under way.
   */
  get trigger(): string {
    return this.#search?.trigger ?? '';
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

  override focus(options?: FocusOptions) {
    this.#textareaElementRef.value?.focus(options);
  }

  formDisabledCallback(isDisabled: boolean): void {
    afterReflection(() => {
      this.isFormDisabled = isDisabled;
    });
  }

  formResetCallback(): void {
    this.#tokens = [];
    this.value = this.getAttribute('value') ?? '';
    this.#search = undefined;
    this.resetValidityFeedback();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    const text = typeof state === 'string' ? state : '';
    const saved = savedState(text);

    this.#tokens = [];
    this.value = saved?.value ?? text;
    this.tokens = saved?.tokens ?? [];
    this.#search = undefined;
  }

  /**
   * Puts a token in place of the selection, or at the caret, and moves the
   * caret after it, for a token from somewhere other than the listbox, such
   * as a toolbar button. `value` is the text unless it's given. Like a native
   * textarea's `setRangeText()`, it dispatches no "input" or "change".
   */
  insertToken(text: string, value: string = text): void {
    const control = this.#selectionControl();
    const { selectionEnd: end, selectionStart: start } = control;

    this.#replace(control, text, start, end);
    this.#addToken({ start, text, value });
  }

  override render() {
    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    //
    // `aria-activedescendant` is the exception. It's set as an element by
    // OptionsController, since an IDREF can't reach the slotted Options.
    //
    // The listbox is never focused, so its keyboard is the textarea's.
    //
    /* eslint-disable lit-a11y/click-events-have-key-events */
    return html`<label for="textarea" id="label" part="label">
        <!-- The label -->
        ${this.label}
      </label>

      <!--
        Its "mousedown" puts the caret in the textarea when its padding, which
        isn't the textarea's, is pressed.
      -->
      <div part="field" @mousedown=${this.#onFieldMousedown}>
        <!--
          The box around the text, which grows with it
        -->

        <!--
          No space between the tags and what's in them, which would be shown,
          since the text keeps its spaces.
        -->
        <!-- prettier-ignore -->
        <div aria-hidden="true" data-test="highlights" part="highlights"><!--
          The text again, behind the textarea, with each token in an element that can be styled. Hidden from the accessibility tree, where the textarea has the text already.
          @part token - A token, behind its text
          @part query - The trigger and what's typed after it, behind their text, while a search is under way
        -->${this.#renderHighlights()}</div>

        <textarea
          aria-autocomplete="list"
          aria-controls="listbox"
          aria-describedby="description"
          aria-invalid=${this.#isShowValidationFeedback ? 'true' : 'false'}
          data-test="textarea"
          id="textarea"
          maxlength=${ifDefined(this.maxlength)}
          minlength=${ifDefined(this.minlength)}
          part="textarea"
          placeholder=${ifDefined(this.placeholder)}
          rows=${ifDefined(this.rows)}
          ?disabled=${this.#isDisabled}
          ?readonly=${this.readonly}
          ?required=${this.required}
          @blur=${this.#onTextareaBlur}
          @change=${this.#onTextareaChange}
          @input=${this.#onTextareaInput}
          @keydown=${this.#onTextareaKeydown}
          @keyup=${this.#onTextareaCaretMove}
          @pointerup=${this.#onTextareaCaretMove}
          ${ref(this.#textareaElementRef)}
        ></textarea>
      </div>

      <!--
        "manual" rather than "auto". Focus never leaves the textarea while the
        listbox is open, so leaving the textarea is what dismisses it, and the
        textarea handles Escape.

        Its "mousedown" is cancelled so a click on an Option doesn't take focus
        from the textarea, which would close the listbox before the click
        lands.
      -->
      <div
        aria-busy=${this.busy ? 'true' : 'false'}
        aria-labelledby="label"
        data-test="listbox"
        id="listbox"
        part="listbox"
        style=${styleMap(popupPosition(this))}
        popover="manual"
        role="listbox"
        @click=${this.#onListboxClick}
        @mousedown=${this.#onListboxMousedown}
        ${ref(this.#listboxElementRef)}
      >
        <!-- The Options, in a popover under the query -->
        <slot
          ${assertSlot([Option, OptionGroup], true)}
          ${ref(this.#slotElementRef)}
        >
          <!-- @type {Option | OptionGroup} -->
        </slot>

        ${when(
          this.busy,
          () =>
            html`<div part="loading">
              <slot name="loading">
                <!-- @type {Element | string} -->
              </slot>
            </div>`,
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
    this.#textareaElementRef.value?.select();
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
      this.#textareaElementRef.value,
    );
  }

  setSelectionRange(
    start: number,
    end: number,
    direction?: 'forward' | 'backward' | 'none',
  ): void {
    this.#selectionControl().setSelectionRange(start, end, direction);
  }

  setValidity(flags?: ValidityStateFlags, message?: string): void {
    // From here on the consumer owns validity, so the native textarea's stops
    // being mirrored onto the host.
    this.#hasCustomValidity = true;
    this.validityMessage = message;

    this.#internals.setValidity(flags, ' ', this.#textareaElementRef.value);
  }

  override updated() {
    const visible = new Set<Element>(this.#visible);

    for (const option of this.options) {
      option.hidden = !visible.has(option);
    }

    // A group with nothing left in it is hidden too, so its label isn't left
    // naming nothing.
    const parents = new Set(
      this.options.map(({ parentElement }) => parentElement),
    );

    for (const parent of parents) {
      if (parent instanceof OptionGroup) {
        parent.hidden = [...parent.children].every((child) => {
          return !visible.has(child);
        });
      }
    }

    this.#writeValue();
    this.#togglePopover();

    // The first Option is active, so Enter chooses it, including once Options
    // that were loading are in. Closing leaves nothing to point at.
    if (!this.#isOpen) {
      this.#options.activeOption = null;
    } else if (!this.#options.activeOption) {
      this.#options.first();
    }

    this.#setState('busy', this.busy);
    this.#setState('disabled', this.#isDisabled);
    this.#setState('open', this.#isOpen);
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

    // No search while it can't be typed in.
    if (this.#isDisabled || this.readonly) {
      this.#search = undefined;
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
    target: () => this.#textareaElementRef.value,
  });

  // The token being put in, while its text is, so it's in `tokens` and the
  // form's data by the time "input" is dispatched.
  #chosenToken?: TokenFieldToken;

  // Where a search was closed by Escape, so typing on after it doesn't open
  // it again. Cleared when focus leaves.
  #dismissedAt?: number;

  #hasCustomValidity = false;

  #internals: ElementInternals;

  #invalidEvent?: Event;

  #listboxElementRef = createRef<HTMLDivElement>();

  // Selection is left off: choosing an Option adds a token rather than
  // selecting it. Options that don't match what's been typed aren't shown, so
  // they can't be active and the arrow keys skip them.
  #options = new OptionsController(this, {
    activeDescendantElement: () => this.#textareaElementRef.value,
    groupClass: OptionGroup,
    isDisabled: () => this.#isDisabled,
    isSelecting: false,
    isShown: (option) => this.#isVisible(option),
    onChange: () => {
      this.requestUpdate();
    },
    slot: () => this.#slotElementRef.value,
  });

  // Tokens that edits took away, so undo and redo can put them back.
  #removedTokens: TokenFieldToken[] = [];

  // The search under way: where its trigger is, which trigger, and what's
  // been typed after it.
  #search?: { query: string; start: number; trigger: string };

  #slotElementRef = createRef<HTMLSlotElement>();

  #strings = new StringsController(this, tokenFieldStrings);

  #textareaElementRef = createRef<HTMLTextAreaElement>();

  // In the order they appear, none overlapping.
  #tokens: TokenFieldToken[] = [];

  #value = '';

  get #isDisabled() {
    return this.disabled || this.isFormDisabled;
  }

  // Open while there's a search and something to show for it, or while what
  // will be is loading.
  get #isOpen() {
    return (
      this.#search !== undefined &&
      !this.#isDisabled &&
      !this.readonly &&
      (this.busy || this.#visible.length > 0)
    );
  }

  get #isShowValidationFeedback() {
    return (
      !this.#isDisabled &&
      !this.validity.valid &&
      this.hasReportedValidityOrSubmitted
    );
  }

  // The Options that match what's been typed. None without a search.
  get #visible() {
    return this.options.filter((option) => this.#isVisible(option));
  }

  #onFieldMousedown = (event: MouseEvent) => {
    const textarea = this.#textareaElementRef.value;

    if (!textarea || event.target === textarea || this.#isDisabled) {
      return;
    }

    event.preventDefault();
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  };

  #onListboxClick = (event: MouseEvent) => {
    const option = this.options.find((option) => {
      return event.target instanceof Node && option.contains(event.target);
    });

    if (option && !option.disabled) {
      this.#choose(option);
    }
  };

  #onListboxMousedown = (event: MouseEvent) => {
    event.preventDefault();
  };

  #onTextareaBlur = () => {
    this.#search = undefined;
    this.#dismissedAt = undefined;
    this.requestUpdate();

    this.isBlurring = true;
    this.reportValidity();
    this.isBlurring = false;
  };

  // A click or a key that moves the caret may leave it inside a token, or
  // away from the search under way.
  #onTextareaCaretMove = () => {
    const textarea = this.#textareaElementRef.value;

    /* v8 ignore next 3 */
    if (!textarea) {
      return;
    }

    this.#snapSelection(textarea);
    this.#updateSearch(textarea, false);
  };

  // "change" doesn't compose and never leaves the shadow root. The host's own
  // is dispatched by name so the analyzer sees it.
  #onTextareaChange = () => {
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };

  #onTextareaInput = (event: InputEvent) => {
    // "input" composes, so the original is stopped first or it would escape
    // alongside the host's.
    event.stopPropagation();

    const textarea = this.#textareaElementRef.value;

    /* v8 ignore next 3 */
    if (!textarea) {
      return;
    }

    this.#edit(textarea, event.inputType);
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.#updateSearch(textarea, true);
  };

  #onTextareaKeydown = (event: KeyboardEvent) => {
    const textarea = this.#textareaElementRef.value;

    // Enter, Escape and the arrows belong to an input method while it's
    // composing. A read-only textarea's keys are all its own.
    if (!textarea || isComposing(event) || this.readonly) {
      return;
    }

    if (this.#isOpen && this.#onListboxKeydown(event)) {
      event.preventDefault();

      return;
    }

    const isModified = event.altKey || event.ctrlKey || event.metaKey;

    if (isModified) {
      return;
    }

    if (event.key === 'Backspace' || event.key === 'Delete') {
      this.#removeTokenAtCaret(event, textarea);

      return;
    }

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      this.#stepOverToken(event, textarea);
    }
  };

  #addToken(token: TokenFieldToken) {
    this.#tokens = [...this.#tokens, token].toSorted(
      (a, b) => a.start - b.start,
    );

    this.requestUpdate();
    announce(this.addedLabel(token.text), { source: this });
  }

  // The trigger and what's typed after it become the Option's token, and a
  // space after it, unless there's one already, so typing goes on after it.
  #choose(option: Option) {
    const textarea = this.#textareaElementRef.value;
    const search = this.#search;

    /* v8 ignore next 3 */
    if (!textarea || !search) {
      return;
    }

    const text = `${search.trigger}${option.text}`;
    const end = search.start + search.trigger.length + search.query.length;
    const isSpaced = /^\s/u.test(textarea.value.slice(end));

    this.#search = undefined;
    this.#chosenToken = { start: search.start, text, value: option.value };

    this.#userEdit(
      textarea,
      `${text}${isSpaced ? '' : ' '}`,
      search.start,
      end,
    );

    this.#chosenToken = undefined;

    // Past the space that's already there, so typing goes on after it.
    if (isSpaced) {
      textarea.setSelectionRange(
        search.start + text.length + 1,
        search.start + text.length + 1,
      );
    }

    announce(this.addedLabel(text), { source: this });
  }

  // Brings the tokens in step with an edit to the textarea's text, which has
  // already happened, then takes its value. The edit is worked out from
  // what's the same at either end of the old and new text, with the caret
  // marking where it ended, so typing a character that's also next to it
  // isn't mistaken for an edit somewhere else.
  #edit(textarea: HTMLTextAreaElement, inputType?: string) {
    const old = this.#value;
    const next = textarea.value;
    const caret = textarea.selectionEnd;

    let suffix = 0;
    const maxSuffix = Math.min(old.length, next.length - caret);

    while (
      suffix < maxSuffix &&
      old[old.length - 1 - suffix] === next[next.length - 1 - suffix]
    ) {
      suffix++;
    }

    let prefix = 0;
    const maxPrefix = Math.min(old.length, next.length) - suffix;

    while (prefix < maxPrefix && old[prefix] === next[prefix]) {
      prefix++;
    }

    const oldEnd = old.length - suffix;
    const newEnd = next.length - suffix;
    const shift = next.length - old.length;
    const removed: TokenFieldToken[] = [];

    // Those before the edit stay, those after it move with it, and those it
    // touches are no longer tokens.
    const tokens = this.#tokens.flatMap((token) => {
      if (token.start + token.text.length <= prefix) {
        return [token];
      }

      if (token.start >= oldEnd) {
        return [{ ...token, start: token.start + shift }];
      }

      removed.push(token);

      return [];
    });

    // Undo and redo put back the text of tokens an edit took away, so they
    // put back the tokens too. They may put back only some of a token's text:
    // redoing a choice leaves the "@" that was typed for it.
    const isHistory =
      inputType === 'historyUndo' || inputType === 'historyRedo';

    const restored = isHistory
      ? this.#removedTokens.filter((token) => {
          return (
            token.start < newEnd &&
            token.start + token.text.length > prefix &&
            next.slice(token.start, token.start + token.text.length) ===
              token.text
          );
        })
      : [];

    // Only the last one taken away from each place, so one that's chosen,
    // undone and chosen again isn't put back twice.
    this.#removedTokens = [
      ...this.#removedTokens.filter(
        (token) =>
          !restored.includes(token) &&
          removed.every(
            ({ start, text }) => start !== token.start || text !== token.text,
          ),
      ),
      ...removed,
    ];

    this.#tokens = [
      ...tokens,
      ...restored,
      ...(this.#chosenToken ? [this.#chosenToken] : []),
    ].toSorted((a, b) => a.start - b.start);

    this.value = next;
  }

  // Works out the search at the caret: a trigger before it, at the start of a
  // word, with no space or token between them.
  #findSearch(textarea: HTMLTextAreaElement) {
    const { selectionEnd, selectionStart, value } = textarea;

    if (selectionStart !== selectionEnd || this.triggers === '') {
      return;
    }

    for (let index = selectionStart - 1; index >= 0; index--) {
      const character = value.charAt(index);

      if (/\s/u.test(character) || this.#isInToken(index)) {
        return;
      }

      if (
        this.triggers.includes(character) &&
        beforeTrigger.test(value.charAt(index - 1))
      ) {
        return {
          query: value.slice(index + 1, selectionStart),
          start: index,
          trigger: character,
        };
      }
    }

    return;
  }

  #isInPlace(token: TokenFieldToken) {
    return (
      this.#value.slice(token.start, token.start + token.text.length) ===
      token.text
    );
  }

  #isInToken(index: number) {
    return this.#tokens.some((token) => {
      return token.start <= index && index < token.start + token.text.length;
    });
  }

  #isVisible(option: Option) {
    const search = this.#search;

    return (
      search !== undefined && this.filter(option, search.query, search.trigger)
    );
  }

  // Returns whether the key was the listbox's.
  #onListboxKeydown(event: KeyboardEvent): boolean {
    const options = this.#options;

    if (event.key === 'ArrowDown') {
      options.next();

      return true;
    }

    if (event.key === 'ArrowUp') {
      options.previous();

      return true;
    }

    const active = options.activeOption;

    if ((event.key === 'Enter' || event.key === 'Tab') && active) {
      this.#choose(active);

      return true;
    }

    // What was typed stays as text, and typing on doesn't open it again.
    if (event.key === 'Escape') {
      this.#dismissedAt = this.#search?.start;
      this.#search = undefined;
      this.requestUpdate();

      return true;
    }

    return false;
  }

  // As a token's text is removed, so is the rest of it. Backspace at its end
  // or Delete at its start, or either inside it.
  #removeTokenAtCaret(event: KeyboardEvent, textarea: HTMLTextAreaElement) {
    const { selectionEnd: end, selectionStart: start } = textarea;

    if (start !== end) {
      return;
    }

    const isBackward = event.key === 'Backspace';

    const token = this.#tokens.find((token) => {
      const tokenEnd = token.start + token.text.length;

      return isBackward
        ? token.start < start && start <= tokenEnd
        : token.start <= start && start < tokenEnd;
    });

    if (!token) {
      return;
    }

    event.preventDefault();
    this.#userEdit(textarea, '', token.start, token.start + token.text.length);
    announce(this.removedLabel(token.text), { source: this });
  }

  #renderHighlights() {
    const text = this.#value;
    const search = this.#search;

    const ranges: { end: number; part: string; start: number }[] =
      this.#tokens.map((token) => ({
        end: token.start + token.text.length,
        part: 'token',
        start: token.start,
      }));

    if (search) {
      ranges.push({
        end: search.start + search.trigger.length + search.query.length,
        part: 'query',
        start: search.start,
      });
    }

    ranges.sort((a, b) => a.start - b.start);

    const pieces = [];
    let index = 0;

    for (const range of ranges) {
      pieces.push(
        text.slice(index, range.start),
        html`<span part=${range.part}
          >${text.slice(range.start, range.end)}</span
        >`,
      );

      index = range.end;
    }

    // A line break at the end takes up a line in the textarea, but not in an
    // element, without something after it.
    pieces.push(
      text.slice(index),
      text.endsWith('\n') ? zeroWidthSpace : nothing,
    );

    return pieces;
  }

  // Replaces part of the text without the user's undo or any events, as
  // `setRangeText()` does.
  #replace(
    textarea: HTMLTextAreaElement,
    text: string,
    start: number,
    end: number,
  ) {
    textarea.setRangeText(text, start, end, 'end');
    this.#edit(textarea);
  }

  // Before the first render there's no textarea, so a detached one stands in
  // for it, with the same value.
  #selectionControl(): HTMLTextAreaElement {
    const textarea = this.#textareaElementRef.value;

    if (textarea) {
      return textarea;
    }

    const detached = document.createElement('textarea');
    detached.value = this.value;

    return detached;
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // A caret inside a token goes to the nearer edge of it, and a selection
  // that starts or ends inside one grows to take all of it.
  #snapSelection(textarea: HTMLTextAreaElement) {
    const { selectionDirection, selectionEnd, selectionStart } = textarea;
    let start = selectionStart;
    let end = selectionEnd;

    for (const token of this.#tokens) {
      const tokenEnd = token.start + token.text.length;

      if (start === end && token.start < start && start < tokenEnd) {
        const edge =
          start - token.start < tokenEnd - start ? token.start : tokenEnd;

        start = edge;
        end = edge;
      } else {
        if (token.start < start && start < tokenEnd) {
          start = token.start;
        }

        if (token.start < end && end < tokenEnd) {
          end = tokenEnd;
        }
      }
    }

    if (start !== selectionStart || end !== selectionEnd) {
      textarea.setSelectionRange(start, end, selectionDirection);
    }
  }

  // Left and Right step over a token rather than into it, as over a single
  // character. With Shift, the selection grows or shrinks over it the same
  // way. In a right-to-left page, Left and Right swap.
  #stepOverToken(event: KeyboardEvent, textarea: HTMLTextAreaElement) {
    const { selectionDirection, selectionEnd, selectionStart } = textarea;
    const isRtl = textarea.matches(':dir(rtl)');
    const isBackward = (event.key === 'ArrowLeft') !== isRtl;

    // The end of the selection that moves. Without Shift, a selection
    // collapses as the browser has it.
    if (!event.shiftKey && selectionStart !== selectionEnd) {
      return;
    }

    const isFocusAtStart =
      selectionStart !== selectionEnd && selectionDirection === 'backward';

    const focus = isFocusAtStart ? selectionStart : selectionEnd;
    const anchor = isFocusAtStart ? selectionEnd : selectionStart;

    const token = this.#tokens.find((token) => {
      return (
        (isBackward ? token.start + token.text.length : token.start) === focus
      );
    });

    if (!token) {
      return;
    }

    event.preventDefault();

    const to = isBackward ? token.start : token.start + token.text.length;

    if (!event.shiftKey) {
      textarea.setSelectionRange(to, to);
    } else if (to < anchor) {
      textarea.setSelectionRange(to, anchor, 'backward');
    } else {
      textarea.setSelectionRange(anchor, to, 'forward');
    }
  }

  #togglePopover() {
    const listbox = this.#listboxElementRef.value;

    /* v8 ignore next 3 */
    if (!listbox) {
      return;
    }

    const isOpen = listbox.matches(':popover-open');

    if (this.#isOpen && !isOpen) {
      listbox.showPopover();
    } else if (!this.#isOpen && isOpen) {
      listbox.hidePopover();
    }
  }

  #updateFormValue() {
    const isSubmittable = !this.#isDisabled && this.name !== '';
    const state = JSON.stringify({ tokens: this.#tokens, value: this.value });

    if (!isSubmittable && !this.tokenName) {
      this.#internals.setFormValue(null, state);

      return;
    }

    const data = new FormData();

    if (isSubmittable) {
      data.append(this.name, this.value);
    }

    if (this.tokenName && !this.#isDisabled) {
      for (const token of this.#tokens) {
        data.append(this.tokenName, token.value);
      }
    }

    this.#internals.setFormValue(data, state);
  }

  // Typing starts a search, and moving the caret only keeps or ends the one
  // under way.
  #updateSearch(textarea: HTMLTextAreaElement, isTyping: boolean) {
    const found = this.#findSearch(textarea);
    const previous = this.#search;

    const isKept =
      found !== undefined &&
      found.start !== this.#dismissedAt &&
      (isTyping || found.start === previous?.start);

    const search = isKept ? found : undefined;

    if (
      search?.query === previous?.query &&
      search?.start === previous?.start
    ) {
      return;
    }

    this.#search = search;

    if (search) {
      // From the first match again, as what matches has changed.
      this.#options.activeOption = null;
    }

    this.requestUpdate();

    // For loading Options that match what's typed, such as from a server.
    // Before the update, so a listener that sets `busy` keeps the listbox open
    // while what matches is on its way.
    if (search) {
      this.dispatchEvent(
        new Event('search', { bubbles: true, composed: true }),
      );
    }
  }

  // The native textarea is the one deciding. Reading its `validity` and
  // copying the flags across is all this does, so `minlength` and `maxlength`
  // behave the way they do on a `<textarea>`.
  #updateValidity() {
    // The consumer owns validity once they've set it themselves.
    if (this.#hasCustomValidity) {
      return;
    }

    const textarea = this.#textareaElementRef.value;

    /* v8 ignore next 3 */
    if (!textarea) {
      return;
    }

    if (textarea.validity.valid) {
      this.#internals.setValidity({});

      return;
    }

    this.#internals.setValidity(
      {
        tooLong: textarea.validity.tooLong,
        tooShort: textarea.validity.tooShort,
        valueMissing: textarea.validity.valueMissing,
      },
      /* v8 ignore next */
      textarea.validationMessage || ' ',
      textarea,
    );
  }

  // Replaces part of the text the way the user would have, so it's undone by
  // the user's undo, through `execCommand()`, which edits a focused textarea
  // as typing does and dispatches "input". Where that does nothing, the text
  // is replaced directly, and "input" dispatched for it.
  #userEdit(
    textarea: HTMLTextAreaElement,
    text: string,
    start: number,
    end: number,
  ) {
    textarea.setSelectionRange(start, end);

    const isEdited =
      this.renderRoot instanceof ShadowRoot &&
      this.renderRoot.activeElement === textarea &&
      document.execCommand(text === '' ? 'delete' : 'insertText', false, text);

    /* v8 ignore next 4 */
    if (!isEdited) {
      this.#replace(textarea, text, start, end);
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    }
  }

  #writeValue() {
    const textarea = this.#textareaElementRef.value;

    // Only when it differs. Writing the value back on every keystroke would
    // clear the textarea's record of having been edited by the user, which
    // `minlength` and `maxlength` key off, and move the caret to the end.
    if (textarea && textarea.value !== this.#value) {
      textarea.value = this.#value;
    }
  }
}
