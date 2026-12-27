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
import Option from './option.class.js';
import OptionGroup from './option-group.class.js';
import styles from './listbox.styles.js';
import afterReflection from './library/after-reflection.js';
import OptionsController from './library/options-controller.js';
import browserValidationMessage from './library/browser-validation-message.js';
import Virtualizer from './library/virtualizer.js';
import LoadMoreController from './library/load-more.js';
import ReorderController, {
  type MovedAnnouncement,
} from './library/reorder.js';
import StringsController, { reorderStrings } from './library/strings.js';

/**
 * A list of Options to select one or more from, with no visual styles.
 *
 * There's no native listbox: `<select>` draws its own options, and they can't
 * be anything but text. So this is a `<div role="listbox">` and ARIA does the
 * rest. Not a `<ul>`: a list may only hold list items, which neither a slot nor
 * an Option is, and the role would replace its semantics anyway.
 *
 * Options are found by class rather than by tag name, so your subclass of
 * Option can be named anything.
 *
 * Focus stays on the listbox, and the active Option is pointed at with
 * `aria-activedescendant` rather than focused, the way the APG's own listbox
 * does it. It's what lets a Combobox keep focus in its input while the user
 * moves through the Options, and a Select keep it on its button. Read or set
 * the active Option with `activeOption`.
 *
 * The arrow keys, Home and End move the active Option, stopping at each end
 * and skipping disabled Options. Typing moves it to the next Option whose
 * label starts with what was typed. Space, Enter, and a click select it, or
 * toggle it when `multiple` is set. Then, as in the APG's multi-select
 * listbox, Shift with an arrow key moves and toggles, Shift with Space selects
 * every Option from the one last selected to the active one, Control or
 * Command with Shift and Home or End selects every Option from the active one
 * to the first or last and moves there, and Control or Command with A selects
 * every Option, or none when all of them already are.
 *
 * With `reorderable`, the user moves Options. Drag one and drop it before or
 * after another, or hold Control or Command and Shift and press Up or Down to
 * move the active one past the one beside it. Options move among those in the
 * same Option Group, or among those in none. The Option is moved in the DOM,
 * dispatches "move", and screenreaders are told where it is now, such as
 * "Apple moved to position 2 of 3". Change what they're told with
 * `movedLabel`. Touch doesn't drag, so a Listbox can still be scrolled by
 * touch. Moving an Option doesn't change which are selected, so it dispatches
 * no "change", but `values` follows the order they're in.
 *
 * To load Options as they're scrolled to, add more when it dispatches
 * "loadmore", which it does as the end of its Options nears the user's view,
 * and set `busy` while you load them. While it's busy, screenreaders are told
 * so, what's in the `loading` slot shows at the end, and it doesn't ask again.
 * When there's nothing more, add nothing and leave `busy` unset. It asks again
 * only once the end is scrolled away from and back to.
 *
 * Style it through its parts and through `:state(busy)`, `:state(disabled)`,
 * `:state(error)`, and `:state(required)`, and each Option through
 * `:state(active)`, `:state(disabled)`, and `:state(selected)`.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {boolean} [busy=false] - More is loading. A screenreader waits until it's unset, as `aria-busy` says, and the `loading` slot shows at the end. "loadmore" isn't dispatched while it's set.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [instructions-label] - Describes the listbox to screenreaders while it's `reorderable`, with the keys that move an Option. "To move the active item…" in English when unset.
 * @attr {boolean} [multiple=false] - Lets more than one be selected at a time.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {boolean} [reorderable=false] - Lets the user move Options, by dragging them or with the keyboard.
 * @attr {boolean} [required=false] - Makes it invalid while it has no value, as `required` does a native control.
 * @attr {string} [value=''] - The value of the first selected and enabled Option. Setting it selects the Option with that value, and only that one. Not reflected, to match a native control.
 * @attr {boolean} [virtual=false] - Lays out only the Options in or near view, for a Listbox with thousands. Give `::part(listbox)` a block size so it scrolls. Options are taken to be the same height as each other.
 *
 * @slot {Option | OptionGroup}
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [loading] - Shown at the end while it's `busy`, such as a spinner or “Loading…”. It's hidden from the accessibility tree, where `aria-busy` says it's loading.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart description - Text about the Listbox, and its validity message when it has one
 * @csspart label - The label
 * @csspart listbox - The Options
 * @csspart loading - Around the `loading` slot, at the end while it's `busy`
 * @csspart validity-message - The validity message, which says why the value is invalid
 *
 * @cssstate busy - While it's `busy`, loading more.
 * @cssstate disabled - While it's disabled.
 * @cssstate error - While it's invalid and its validity message shows, which is once its validity is reported, as when its form is submitted.
 * @cssstate required - While it's required, for styles such as an asterisk.
 *
 * @fires {Event} change - When the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} input - As the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} invalid - When a check finds its value invalid, as a native control's does. Cancel it to leave the validity message unshown, after a blur, a submit or `reportValidity()`, and focus where it is.
 * @fires {Event} loadmore - When the end of it nears the user's view, while it isn't `busy`, for loading more. Set `busy` while you load, and add nothing when there's nothing more.
 *
 * @prop {Option | null} activeOption - The Option the user is on, which Space, Enter and typeahead act from. It's pointed at rather than focused, so focus stays where it is.
 * @prop {string} defaultValue - The value it selects when none of its Options has `selected`, and goes back to when its form resets. It's the `value` attribute, so setting it sets the attribute, and `value` with it.
 *
 * @readonly
 * @prop {HTMLFormElement | null} form - The form it belongs to, or `null`.
 *
 * @readonly
 * @prop {NodeList} labels - The `<label>` elements associated with it, as a native control's `labels`: each `<label for>` that names its `id`, and a `<label>` around it.
 *
 * @prop {MovedAnnouncement} movedLabel - What screenreaders are told when an Option is moved, from its text and where it is among its siblings, from 1. "Apple moved to position 2 of 3" and so on in English when unset.
 *
 * @readonly
 * @prop {Option[]} options - Its Options, in order.
 *
 * @readonly
 * @prop {Option[]} selectedOptions - Selected and enabled Options, in the order they appear.
 *
 * @readonly
 * @prop {string} validationMessage - What's wrong, as the validity message says it: the message given to `setCustomValidity()` or `setValidity()`, or else the browser's own. Empty while it's valid.
 *
 * @readonly
 * @prop {ValidityState} validity - Its `ValidityState`, as a native control's.
 *
 * @prop {string[]} values - The value of every selected and enabled Option, in the order they appear. Setting it selects the Options with those values, and only those.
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
export default class Listbox extends LitElement {
  static formAssociated = true;

  @property({ reflect: true })
  @required
  label?: string;

  @property({ reflect: true, type: Boolean })
  busy = false;

  @property({ reflect: true, type: Boolean })
  disabled = false;

  @property({ attribute: 'hide-label', reflect: true, type: Boolean })
  hideLabel = false;

  /**
   * Describes the listbox to screenreaders while it's `reorderable`, with the
   * keys that move an Option. "To move the active item…" in English when
   * unset.
   */
  @property({ attribute: 'instructions-label', reflect: true })
  instructionsLabel?: string;

  /**
   * What screenreaders are told when an Option is moved, from its text and
   * where it is among its siblings, from 1. "Apple moved to position 2 of 3"
   * and so on in English when unset.
   */
  @property({ attribute: false })
  movedLabel: MovedAnnouncement = (...arguments_) =>
    this.#strings.value.reorderMoved(...arguments_);

  @property({ reflect: true, type: Boolean })
  multiple = false;

  @property({ reflect: true, useDefault: true })
  name = '';

  /**
   * Lets the user move Options, by dragging them or with the keyboard.
   */
  @property({ reflect: true, type: Boolean })
  reorderable = false;

  @property({ reflect: true, type: Boolean })
  required = false;

  /**
   * Lays out only the Options in or near view, for a Listbox with thousands.
   * Give `::part(listbox)` a block size so it scrolls. Options are taken to be
   * the same height as each other.
   */
  @property({ reflect: true, type: Boolean })
  virtual = false;

  /**
   * The value of the first selected and enabled Option. Setting it selects
   * the Option with that value, and only that one. Not reflected, to match a
   * native control.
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

  // Whether the listbox itself takes focus, as it does unless a subclass
  // keeps focus elsewhere. See `focusElement`.
  /** @internal For Slab's own subclasses. Not public API. */
  protected readonly isListboxFocusable: boolean = true;

  /**
   * The Option the user is on, which Space, Enter and typeahead act from.
   * It's pointed at rather than focused, so focus stays where it is.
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

  // Those assigned to its default slot, found by class so a renamed subclass
  // still counts.
  get options(): Option[] {
    return this.#options.options;
  }

  /**
   * Selected and enabled Options, in the order they appear.
   */
  get selectedOptions(): Option[] {
    return this.#options.selectedOptions;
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
   * The value of every selected and enabled Option, in the order they appear.
   * Setting it selects the Options with those values, and only those.
   *
   * @default []
   */
  get values(): string[] {
    return this.#options.values;
  }

  set values(values: string[]) {
    this.#options.values = values;
  }

  // The element that takes focus and points at the active Option with
  // `aria-activedescendant`: the listbox, unless a subclass such as
  // Autocomplete keeps focus in an input of its own.
  /** @internal For Slab's own subclasses. Not public API. */
  protected get focusElement(): HTMLElement | undefined {
    return this.#listboxElementRef.value;
  }

  /** @internal For Slab's own subclasses. Not public API. */
  protected get internals(): ElementInternals {
    return this.#internals;
  }

  // Whether it's disabled, by `disabled` or by a disabled `<fieldset>`.
  /** @internal For Slab's own subclasses. Not public API. */
  protected get isEffectivelyDisabled(): boolean {
    return this.#isDisabled;
  }

  // Whether the validity message and `:state(error)` show.
  /** @internal For Slab's own subclasses. Not public API. */
  protected get isShowingValidityFeedback(): boolean {
    return this.#isShowValidationFeedback;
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
    this.focusElement?.focus(options);
  }

  formDisabledCallback(isDisabled: boolean): void {
    afterReflection(() => {
      this.isFormDisabled = isDisabled;
    });
  }

  formResetCallback(): void {
    // Back to the initial `value` when no Option says it's selected, the way
    // `value` was used when the Listbox was first rendered.
    this.#options.reset(this.getAttribute('value'));
    this.resetValidityFeedback();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') {
      this.#options.restore([state]);
    } else if (state instanceof FormData) {
      this.#options.restore(
        state
          .getAll(this.name)
          .filter((value): value is string => typeof value === 'string'),
      );
    } else {
      this.#options.restore([]);
    }

    this.#deriveValue();
  }

  // What the focus element does when it loses focus, for a subclass whose
  // focus element isn't the listbox.
  /** @internal For Slab's own subclasses. Not public API. */
  protected handleBlur(): void {
    this.#onListboxBlur();
  }

  // What the focus element does when it gains focus. See `handleBlur()`.
  /** @internal For Slab's own subclasses. Not public API. */
  protected handleFocus(): void {
    this.#onListboxFocus();
  }

  // The listbox's keyboard, for a subclass to hand it the keys it doesn't
  // keep. See `handleBlur()`.
  /** @internal For Slab's own subclasses. Not public API. */
  protected handleKeydown(event: KeyboardEvent): void {
    this.#onListboxKeydown(event);
  }

  // The keys that move the active Option while it's `reorderable`, and Escape
  // while one's dragged, for a subclass that keeps other keys from
  // `handleKeydown()`. Returns whether the key was one of them.
  /** @internal For Slab's own subclasses. Not public API. */
  protected handleReorderKeydown(event: KeyboardEvent): boolean {
    return this.#reorder.keydown(event, this.activeOption ?? undefined);
  }

  // Whether an Option is shown. One that isn't can't be active, and the keys
  // skip it, which is how a subclass filters them. The Option is for the
  // subclass's override.
  /** @internal For Slab's own subclasses. Not public API. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected isOptionShown(option: Option): boolean {
    return true;
  }

  override render() {
    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    //
    // `aria-activedescendant` is the exception. Its IDREF can't reach the
    // Options, which are slotted from the light DOM, so OptionsController sets
    // it as an element instead.
    //
    // The label is a `<span>` because a `<label>` can only name a labelable
    // element, which a `[role=listbox]` `<div>` isn't. A click on it focuses
    // the listbox anyway, as a click on a native select's label does. It needs
    // no keyboard of its own: it's never focused, and the listbox is.
    //
    // eslint-disable-next-line lit-a11y/click-events-have-key-events
    return html`<span id="label" part="label" @click=${this.#onLabelClick}>
        <!-- The label -->
        ${this.label}
      </span>

      ${this.renderBeforeListbox()}

      <div
        aria-busy=${this.busy ? 'true' : 'false'}
        aria-describedby=${
          this.reorderable ? 'description instructions' : 'description'
        }
        aria-disabled=${this.#isDisabled ? 'true' : 'false'}
        aria-invalid=${this.#isShowValidationFeedback ? 'true' : 'false'}
        aria-labelledby="label"
        aria-multiselectable=${this.multiple ? 'true' : 'false'}
        aria-required=${this.required ? 'true' : 'false'}
        data-test="listbox"
        id="listbox"
        part="listbox"
        role="listbox"
        tabindex=${ifDefined(
          this.#isDisabled || !this.isListboxFocusable ? undefined : 0,
        )}
        @blur=${this.#onListboxBlur}
        @click=${this.#onListboxClick}
        @focus=${this.#onListboxFocus}
        @keydown=${this.#onListboxKeydown}
        @mousedown=${this.#onListboxMousedown}
        ${ref(this.#listboxElementRef)}
      >
        ${this.#renderSpacer(this.#spacerBeforeElementRef)}

        <!-- The Options -->
        <slot
          ${assertSlot([Option, OptionGroup], true)}
          ${ref(this.#slotElementRef)}
        >
          <!-- @type {Option | OptionGroup} -->
        </slot>

        ${this.#renderSpacer(this.#spacerAfterElementRef)}
        ${this.#loadMore.render(
          when(
            this.busy,
            () =>
              html`<div part="loading">
                <slot name="loading">
                  <!-- @type {Element | string} -->
                </slot>
              </div>`,
          ),
        )}
      </div>

      ${this.renderAfterListbox()}
      ${when(
        this.reorderable,
        () =>
          html`<span hidden id="instructions"
            >${
              this.instructionsLabel ?? this.#strings.value.reorderInstructions
            }</span
          >`,
      )}

      <div id="description" part="description">
        <!-- Text about the Listbox, and its validity message when it has one -->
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

  // What a subclass renders after the listbox, before the description.
  /** @internal For Slab's own subclasses. Not public API. */
  protected renderAfterListbox(): unknown {
    return nothing;
  }

  // What a subclass renders between the label and the listbox.
  /** @internal For Slab's own subclasses. Not public API. */
  protected renderBeforeListbox(): unknown {
    return nothing;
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
      this.#updateFormValue();
    }

    if (changes.has('required')) {
      this.#setState('required', this.required);
      this.#updateValidity();
    }

    if (changes.has('name')) {
      this.#updateFormValue();
    }

    this.#setState('busy', this.busy);
    this.#setState('error', this.#isShowValidationFeedback);

    // Last, so it measures what's been rendered.
    this.#virtualizer.update();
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

  #hasCustomValidity = false;

  #internals: ElementInternals;

  #invalidEvent?: Event;

  #listboxElementRef = createRef<HTMLDivElement>();

  #loadMore = new LoadMoreController(this, {
    canLoad: () => !this.busy && !this.#isDisabled,
    count: () => this.options.length,
    onLoadMore: () => {
      this.dispatchEvent(
        new Event('loadmore', { bubbles: true, composed: true }),
      );
    },
  });

  #options = new OptionsController(this, {
    activeDescendantElement: () => this.focusElement,
    groupClass: OptionGroup,
    isDisabled: () => this.#isDisabled,
    isMultiple: () => this.multiple,
    isShown: (option) => this.isOptionShown(option),
    onChange: () => {
      this.#deriveValue();
    },
    scrollIntoView: (option) => {
      this.#virtualizer.scrollIntoView(option);
    },
    slot: () => this.#slotElementRef.value,
  });

  // The Option the user last selected, where Shift with Space selects from.
  #rangeStart?: Option;

  #reorder = new ReorderController<Option>(this, {
    dragItemOf: (event) => {
      const path = event.composedPath();
      const option = this.options.find((each) => path.includes(each));

      return option && !option.disabled ? option : undefined;
    },
    focus: () => {
      this.focus({ preventScroll: true });
    },
    isEnabled: () => this.reorderable && !this.#isDisabled,
    labelOf: (option) => option.text,
    movedLabel: () => this.movedLabel,
    scrollIntoView: (option) => {
      this.#virtualizer.scrollIntoView(option);
    },
    // Those in the same Option Group, or in none, that are shown.
    siblingsOf: (option) =>
      this.options.filter(
        (each) =>
          each.parentElement === option.parentElement &&
          this.isOptionShown(each),
      ),
  });

  #slotElementRef = createRef<HTMLSlotElement>();

  #spacerAfterElementRef = createRef<HTMLDivElement>();

  #spacerBeforeElementRef = createRef<HTMLDivElement>();

  #strings = new StringsController(this, reorderStrings);

  #virtualizer = new Virtualizer<Option>(this, {
    activeRow: () => this.#options.activeOption,
    groupClass: OptionGroup,
    isEnabled: () => this.virtual,
    rows: () => this.options,
    scroller: () => this.#listboxElementRef.value,
    shownRows: () => this.options.filter((row) => this.isOptionShown(row)),
    spacers: () => [
      this.#spacerBeforeElementRef.value,
      this.#spacerAfterElementRef.value,
    ],
  });

  // What a validation message is anchored to, so reporting validity takes
  // focus somewhere sensible.
  get #anchor() {
    return this.focusElement;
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

  #onListboxBlur = () => {
    this.isBlurring = true;
    this.reportValidity();
    this.isBlurring = false;
  };

  #onListboxClick = (event: MouseEvent) => {
    if (this.#reorder.isClickAfterDrag()) {
      return;
    }

    const option = this.options.find((option) => {
      return event.target instanceof Node && option.contains(event.target);
    });

    if (!option || option.disabled || this.#isDisabled) {
      return;
    }

    this.#options.activeOption = option;
    this.#toggle(option);
  };

  // Without it, the user would be left on an Option that isn't the active one
  // when they Tab in.
  #onListboxFocus = () => {
    if (!this.#options.activeOption) {
      this.#options.activeOption =
        this.selectedOptions.at(0) ??
        this.#options.navigableOptions.at(0) ??
        null;
    }
  };

  #onListboxKeydown = (event: KeyboardEvent) => {
    const options = this.#options;
    const active = options.activeOption;

    if (this.#reorder.keydown(event, active ?? undefined)) {
      return;
    }

    // Modifiers are left alone, other than the ones below, so the browser's
    // and the operating system's shortcuts still work.
    const isModified = event.altKey || event.ctrlKey || event.metaKey;

    const isSelectAll =
      this.multiple &&
      (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      event.key.toLowerCase() === 'a';

    if (isSelectAll) {
      event.preventDefault(); // So the page's text isn't selected
      options.selectAll();
      this.#dispatchChange();

      return;
    }

    const isSelectToEnd =
      this.multiple &&
      (event.ctrlKey || event.metaKey) &&
      event.shiftKey &&
      !event.altKey &&
      (event.key === 'Home' || event.key === 'End');

    if (isSelectToEnd) {
      event.preventDefault(); // Prevent page scroll
      const to = event.key === 'Home' ? options.first() : options.last();

      if (active && to) {
        this.#selectRange(active, to);
      }

      return;
    }

    if (isModified) {
      return;
    }

    // Space is part of what's being typed while there is something, so "Red
    // grape" can be typed out, rather than selecting the active Option
    // part-way. The APG recommends it, and native `<select>` does it too.
    if (event.key === ' ' && options.isTyping) {
      event.preventDefault(); // Prevent page scroll
      options.typeahead(event.key);

      return;
    }

    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault(); // Prevent page scroll and form submission

      if (!active) {
        return;
      }

      const wasSelected = active.selected;

      if (this.multiple && event.shiftKey && event.key === ' ') {
        this.#selectRange(this.#rangeStart ?? active, active);
      } else {
        this.#toggle(active);
      }

      // In WebKit, which doesn't pass the active Option on to screenreaders,
      // so "selected" is said, or the Option is read without it once it isn't.
      if (active.selected !== wasSelected) {
        options.announceActiveItem();
      }

      return;
    }

    const move = {
      // From nothing, ArrowUp goes to the first Option rather than the last.
      ArrowDown: () => options.next(),
      ArrowUp: () => (active ? options.previous() : options.first()),
      End: () => options.last(),
      Home: () => options.first(),
    }[event.key];

    if (move) {
      event.preventDefault(); // Prevent page scroll

      const next = move();

      // Moving and toggling, the APG's shortcut for selecting a run of
      // Options. Nothing's toggled at either end, where the active Option
      // doesn't move.
      if (
        next &&
        this.multiple &&
        event.shiftKey &&
        ['ArrowDown', 'ArrowUp'].includes(event.key) &&
        next !== active
      ) {
        this.#toggle(next);
      }

      return;
    }

    // One character rather than a key name like "Tab" or "Escape".
    if ([...event.key].length === 1) {
      options.typeahead(event.key);
    }
  };

  // A click on an Option leaves focus where it is when that isn't the listbox,
  // so a subclass's input keeps it, and takes it there from anywhere else.
  #onListboxMousedown = (event: MouseEvent) => {
    if (!this.isListboxFocusable) {
      event.preventDefault();
      this.focus();
    }
  };

  #deriveValue() {
    this.#updateFormValue();
    this.#updateValidity();
    this.requestUpdate('value');
  }

  #dispatchChange() {
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  // Nothing for a disabled one, as for a native select's label.
  #onLabelClick() {
    if (!this.#isDisabled) {
      this.focus();
    }
  }

  // Where the Options that aren't rendered would be, while `virtual`. Hidden
  // from the accessibility tree, which has room only for Options and groups
  // in a listbox.
  #renderSpacer(reference: ReturnType<typeof createRef<HTMLDivElement>>) {
    return when(
      this.virtual,
      () =>
        html`<div
          aria-hidden="true"
          data-test="spacer"
          ${ref(reference)}
        ></div>`,
    );
  }

  // What Shift with Space and Control with Shift and Home or End do. Where a
  // range starts from stays put, so another starts from the same place.
  #selectRange(from: Option, to: Option) {
    if (this.#options.selectRange(from, to)) {
      this.#dispatchChange();
    }
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // Selects an enabled Option the user chose, or toggles it when `multiple`.
  #toggle(option: Option) {
    if (this.#options.toggle(option)) {
      this.#dispatchChange();
    }

    // Where Shift with Space selects from.
    if (option.selected) {
      this.#rangeStart = option;
    }
  }

  #updateFormValue() {
    // Empty values count toward the Listbox, but there's nothing to submit.
    const values = this.values.filter((value) => value !== '');

    if (this.name === '' || this.#isDisabled) {
      this.#internals.setFormValue(null);

      return;
    }

    // One entry per value, the way a native `<select multiple>` submits,
    // rather than one entry holding all of them.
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

    if (this.required && this.selectedOptions.length === 0) {
      this.#internals.setValidity(
        { customError: Boolean(this.validityMessage), valueMissing: true },
        browserValidationMessage('select'),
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
