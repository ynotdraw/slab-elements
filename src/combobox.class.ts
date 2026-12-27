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
import { styleMap } from 'lit/directives/style-map.js';
import LitElement from './library/lit-element.js';
import popupPosition, {
  type PopupAlign,
  type PopupPlacement,
} from './library/popup-position.js';
import { onServer } from './library/server-only.js';
import slab from './library/version.js';
import ToggleEvents from './library/toggle-events.js';
import AriaForwarding from './library/aria-forwarding.js';
import handleLabelClicks from './library/label-click.js';
import StringsController, { comboboxStrings } from './library/strings.js';
import assertSlot from './library/assert-slot.js';
import afterReflection from './library/after-reflection.js';
import assertCanShowPicker from './library/assert-can-show-picker.js';
import OptionsController from './library/options-controller.js';
import TagsController from './library/tags-controller.js';
import isFormCheckingValidity from './library/is-form-checking-validity.js';
import {
  isInvalidCancelled,
  preventValidationBubble,
} from './library/validation-bubble.js';
import required from './library/required.js';
import announce from './library/announce.js';
import Option from './option.class.js';
import OptionGroup from './option-group.class.js';
import styles from './combobox.styles.js';
import browserValidationMessage from './library/browser-validation-message.js';
import isComposing from './library/is-composing.js';
import Virtualizer from './library/virtualizer.js';
import LoadMoreController from './library/load-more.js';
import submitForm from './library/submit-form.js';

// How long typing has to pause before the number of results is announced.
const announceDelay = 500;

/**
 * A text input that filters a list of Options as it's typed into, with no
 * visual styles. It's the APG's editable combobox with list autocomplete.
 *
 * Not `<input list>`. A `<datalist>` holds only text, can't be styled, and is
 * drawn differently by every browser, down to whether it filters by prefix or
 * by substring. So this is a real `<input role="combobox">` with a
 * `<div role="listbox">` of slotted Options in a popover beside it.
 *
 * The listbox is its own rather than a nested Listbox. A Listbox has a label,
 * a Tab stop and a form value of its own, all of which a Combobox would have
 * to switch off. What it shares with Listbox is Option, OptionsController, and
 * the way the active
 * Option is pointed at rather than focused: focus stays in the input, and the
 * input's `aria-activedescendant` is set as an element, since an IDREF can't
 * reach the slotted Options. Read or set it with `activeOption`.
 *
 * Typing filters the Options by `filter`, a case-insensitive substring of each
 * Option's text unless it's replaced, and opens the listbox. An Option that
 * doesn't match is hidden, so it's out of the accessibility tree and skipped by
 * the arrow keys. With none left, the listbox closes and the host matches
 * `:state(empty)`, for a "no results" message of your own. Screenreaders are
 * told how many Options are left once typing pauses, from `resultsLabel`.
 *
 * To search for Options as the user types, such as on a server, listen for
 * "search", which it dispatches as `query` changes, and set `filter` to one
 * that matches every Option, so it shows the ones you load rather than
 * filtering them again. Set `busy` while you load them.
 *
 * To load Options as they're scrolled to, add more when it dispatches
 * "loadmore", which it does while it's open, as the end of its Options nears
 * the user's view, and set `busy` while you load them. While it's busy,
 * screenreaders are told so, what's in the `loading` slot shows at the end of
 * the listbox, and it doesn't ask again. The listbox stays open while it's busy
 * with no Options in it, and the count of results waits until it isn't. When
 * there's nothing more, add nothing and leave `busy` unset. It asks again only
 * once the end is scrolled away from and back to.
 *
 * ArrowDown and ArrowUp open the listbox and move the active Option, stopping
 * at each end and skipping disabled Options. Alt with ArrowDown opens it
 * without moving, and Alt with ArrowUp closes it. Enter and a click select the
 * active Option and close the listbox. Escape closes it, and a second Escape
 * clears the input. Home, End and the other caret keys stay the input's. A
 * click or Tab elsewhere closes it, since either takes focus from the input.
 *
 * `value` is the selected Option's value, not what's in the input, which shows
 * that Option's text. Unless `allow-custom` is set, what's typed has to name an
 * Option: when focus leaves, text that matches one's (ignoring case) selects
 * it, an empty input clears the selection, and anything else goes back to the
 * selected Option's text. With `allow-custom`, text that matches no Option is
 * the value as typed. Either way, `value` is what's submitted, and "input" and
 * "change" are dispatched together when it changes, as on a `<select>`, rather
 * than on every keystroke.
 *
 * With `multiple`, choosing an Option toggles it and leaves the listbox open,
 * and what's typed is cleared rather than replaced by the Option's text. Each
 * selected value is shown before the input as a tag, a `<button>` that
 * removes it. Backspace in an empty input removes the last, and Left at the
 * start of the input moves focus to the tags, where Left and Right move
 * between them and Backspace, Delete, Enter and Space remove one. In a
 * right-to-left page, Left and Right swap. They aren't Tab stops, so Tab still
 * leaves the Combobox in one press. `values` lists the
 * selected values in the order they were chosen, and each is submitted as its
 * own entry, as a `<select multiple>` submits them. Text that names an Option
 * adds it, and with `allow-custom` so does text that names none.
 *
 * `readonly` shows the value without letting the user change it: the input
 * can't be typed in, the listbox doesn't open, and the tags are text rather
 * than buttons. It's still focused, read and submitted, where `disabled` leaves
 * it out of the form, and never invalid.
 *
 * Style it through its parts and through `:state(busy)`, `:state(disabled)`,
 * `:state(empty)`, `:state(error)`, `:state(open)`, `:state(readonly)` and
 * `:state(required)`, and each Option through `:state(active)`,
 * `:state(disabled)` and `:state(selected)`. The tags are `::part(tag)`, in
 * `::part(tags)`.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {PopupAlign} [align='start'] - How it lines up with the input: by their start edges, their centers, or their end edges. "start" is the left in a left-to-right page and the right in a right-to-left one.
 * @attr {boolean} [allow-custom=false] - Lets the value be text that matches no Option.
 * @attr {boolean} [busy=false] - More is loading. A screenreader waits until it's unset, as `aria-busy` says, and the `loading` slot shows at the end. "loadmore" isn't dispatched while it's set.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {boolean} [multiple=false] - Lets more than one Option be selected, each shown as a tag that removes it.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {number} [offset=0] - How many pixels farther from the input it sits, on top of any margin on `::part(listbox)`.
 * @attr {boolean} [open=false] - Whether it's open. Set it to open or close it.
 * @attr {string} [placeholder] - Shown while it's empty, as a native input's `placeholder`. It's a hint, not a label.
 * @attr {Extract<PopupPlacement, 'bottom'|'top'>} [placement='bottom'] - The side of the input the listbox opens on, when there's room. It flips when there isn't.
 * @attr {boolean} [readonly=false] - Shows the value without letting the user change it. The listbox doesn't open and the tags can't be removed. It's still focusable and submitted, and never invalid, as a native read-only input isn't.
 * @attr {boolean} [required=false] - Makes it invalid while it has no value, as `required` does a native control.
 * @attr {string} [value=''] - The selected Option's value, or the typed text when `allow-custom` is set and it matches no Option. The first of `values` when `multiple` is set. Setting it selects the Option with that value, and only that one. Like a native input, the attribute is the default value and the property is the current one.
 * @attr {boolean} [virtual=false] - Lays out only the Options in or near view, for a Combobox with thousands. Give `::part(listbox)` a maximum block size so it scrolls. Options are taken to be the same height as each other.
 *
 * @slot {Option | OptionGroup}
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [loading] - Shown at the end while it's `busy`, such as a spinner or “Loading…”. It's hidden from the accessibility tree, where `aria-busy` says it's loading.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart description - Text about the Combobox, and its validity message when it has one
 * @csspart input - The input
 * @csspart label - The label
 * @csspart listbox - The Options, in a popover beside the input
 * @csspart loading - Around the `loading` slot, at the end while it's `busy`
 * @csspart tag - A selected value's button, which removes it
 * @csspart tags - The tags
 * @csspart validity-message - The validity message, which says why the value is invalid
 *
 * @cssstate busy - While it's `busy`, loading more.
 * @cssstate disabled - While it's disabled.
 * @cssstate empty - While no option matches what the user typed, for a "no results" message of your own.
 * @cssstate error - While it's invalid and its validity message shows, which is once its validity is reported, as when its form is submitted.
 * @cssstate open - While it's open.
 * @cssstate readonly - While it's read-only.
 * @cssstate required - While it's required, for styles such as an asterisk.
 *
 * @fires {ToggleEvent} beforetoggle - Before it opens or closes, as a `ToggleEvent` that doesn't bubble. Cancel it while it's opening to keep it closed.
 * @fires {Event} change - When the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} input - As the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} invalid - When a check finds its value invalid, as a native control's does. Cancel it to leave the validity message unshown, after a blur, a submit or `reportValidity()`, and focus where it is.
 * @fires {Event} loadmore - When the end of it nears the user's view, while it isn't `busy`, for loading more. Set `busy` while you load, and add nothing when there's nothing more.
 * @fires {Event} search - As the user types, when `query` changes, for loading the Options that match it, such as from a server. Setting `value` from code doesn't dispatch it.
 * @fires {ToggleEvent} toggle - When it opens or closes, as a `ToggleEvent` with `oldState` and `newState` that doesn't bubble, as a popover's does.
 *
 * @prop {Option | null} activeOption - The Option the user is on, which Enter selects. It's pointed at rather than focused, so focus stays in the input.
 * @prop {string} defaultValue - The value it selects when none of its Options has `selected`, and goes back to when its form resets. It's the `value` attribute, so setting it sets the attribute, and `value` with it.
 * @prop {(option: Option, query: string) => boolean} filter - Whether an Option matches what's been typed. A case-insensitive substring of its text by default.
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
 * @prop {string} query - What the user has typed to filter the Options, which `filter` is given. Empty once what's typed has been settled into a value, as when an Option is chosen or focus leaves.
 *
 * @prop {(text: string) => string} removeLabel - Names each tag's button, which shows only the selected Option's text, from that text. "Remove" and the text in English when unset.
 * @prop {(text: string) => string} removedLabel - What screenreaders are told when a tag is removed, from its text. The text and "removed" in English when unset.
 * @prop {(count: number) => string} resultsLabel - What screenreaders are told once typing pauses, from how many Options are left. "No results", "1 result" and so on in English when unset.
 *
 * @readonly
 * @prop {Option | null} selectedOption - The first selected Option, or `null`.
 *
 * @readonly
 * @prop {Option[]} selectedOptions - The Options of `values`, in the same order. Values that name no Option are left out.
 *
 * @readonly
 * @prop {string} validationMessage - What's wrong, as the validity message says it: the message given to `setCustomValidity()` or `setValidity()`, or else the browser's own. Empty while it's valid.
 *
 * @readonly
 * @prop {ValidityState} validity - Its `ValidityState`, as a native control's.
 *
 * @prop {string[]} values - Every selected value, in the order they were chosen. Only the first when `multiple` isn't set. Setting it selects the Options with those values, and only those.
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
 * @method hide - Closes the listbox.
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
 * @method show - Opens the listbox, unless there's nothing in it to choose: while it's disabled, or when no Option matches what's typed and it isn't `busy`.
 * @method showPicker - Opens the listbox, as `show()` does. As a native input's, it throws without a user gesture, or while it's disabled or read-only.
 *
 * @method toggle - Opens it when it's closed, and closes it when it's open, as a native popover's `togglePopover()` does. `true` only opens it and `false` only closes it. Returns whether it's open.
 * @param {boolean} [force]
 * @returns boolean
 */
export default class Combobox extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  @property({ reflect: true })
  @required
  label?: string;

  /**
   * Lets the value be text that matches no Option.
   */
  @property({ attribute: 'allow-custom', reflect: true, type: Boolean })
  allowCustom = false;

  @property({ reflect: true, type: Boolean })
  busy = false;

  @property({ reflect: true, type: Boolean })
  disabled = false;

  /**
   * Whether an Option matches what's been typed. A case-insensitive substring
   * of its text by default.
   */
  @property({ attribute: false })
  filter: (option: Option, query: string) => boolean = (option, query) => {
    return option.text.toLowerCase().includes(query.toLowerCase());
  };

  @property({ attribute: 'hide-label', reflect: true, type: Boolean })
  hideLabel = false;

  /**
   * Lets more than one Option be selected, each shown as a tag that removes
   * it.
   */
  @property({ reflect: true, type: Boolean })
  multiple = false;

  @property({ reflect: true, useDefault: true })
  name = '';

  @property({ reflect: true, type: Boolean })
  open = false;

  @property({ reflect: true })
  placeholder?: string;

  /**
   * Shows the value without letting the user change it. The listbox doesn't
   * open and the tags can't be removed. It's still focusable and submitted,
   * and never invalid, as a native read-only input isn't.
   */
  @property({ reflect: true, type: Boolean })
  readonly = false;

  /**
   * The side of the input the listbox opens on, when there's room. It flips
   * when there isn't.
   */
  @property({ reflect: true, useDefault: true })
  placement: Extract<PopupPlacement, 'bottom' | 'top'> = 'bottom';

  /**
   * How it lines up with the input: by their start edges, their centers, or
   * their end edges. "start" is the left in a left-to-right page and the
   * right in a right-to-left one.
   */
  @property({ reflect: true, useDefault: true })
  align: PopupAlign = 'start';

  /**
   * How many pixels farther from the input it sits, on top of any margin on
   * `::part(listbox)`.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  offset = 0;

  /**
   * Names each tag's button, which shows only the selected Option's text,
   * from that text. "Remove" and the text in English when unset.
   */
  @property({ attribute: false })
  removeLabel: (text: string) => string = (text) =>
    this.#strings.value.comboboxRemove(text);

  /**
   * What screenreaders are told when a tag is removed, from its text. The text
   * and "removed" in English when unset.
   */
  @property({ attribute: false })
  removedLabel: (text: string) => string = (text) =>
    this.#strings.value.comboboxRemoved(text);

  @property({ reflect: true, type: Boolean })
  required = false;

  /**
   * Lays out only the Options in or near view, for a Combobox with thousands.
   * Give `::part(listbox)` a maximum block size so it scrolls. Options are
   * taken to be the same height as each other.
   */
  @property({ reflect: true, type: Boolean })
  virtual = false;

  /**
   * What screenreaders are told once typing pauses, from how many Options are
   * left. "No results", "1 result" and so on in English when unset.
   */
  @property({ attribute: false })
  resultsLabel: (count: number) => string = (count) =>
    this.#strings.value.comboboxResults(count);

  /**
   * The selected Option's value, or the typed text when `allow-custom` is set
   * and it matches no Option. The first of `values` when `multiple` is set.
   * Setting it selects the Option with that value, and only that one. Like a
   * native input, the attribute is the default value and the property is the
   * current one.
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

  /**
   * Every selected value, in the order they were chosen. Only the first when
   * `multiple` isn't set. Setting it selects the Options with those values,
   * and only those.
   *
   * @default []
   */
  @property({ attribute: false })
  get values(): string[] {
    const values =
      this.#values ?? this.#declaredOptions.map(({ value }) => value);

    return this.multiple ? values : values.slice(0, 1);
  }

  set values(values: string[]) {
    this.#values = values;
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

  /**
   * The Option the user is on, which Enter selects. It's pointed at rather
   * than focused, so focus stays in the input.
   *
   * @default null
   */
  get activeOption(): Option | null {
    return this.#options.activeOption;
  }

  set activeOption(option: Option | null) {
    // One that isn't shown can't be pointed at. See `#options`.
    this.#options.activeOption = option;
  }

  get form(): HTMLFormElement | null {
    return this.#internals.form;
  }

  get labels(): NodeList {
    return this.#internals.labels;
  }

  /**
   * What the user has typed to filter the Options, which `filter` is given.
   * Empty once what's typed has been settled into a value, as when an Option
   * is chosen or focus leaves.
   */
  get query(): string {
    return this.#query ?? '';
  }

  // Those assigned to its default slot, for the same reasons as Listbox's.
  get options(): Option[] {
    return this.#options.options;
  }

  get selectedOption(): Option | null {
    // Read once rather than for each Option, since it's derived from them.
    const selected = this.value;

    return this.options.find(({ value }) => value === selected) ?? null;
  }

  /**
   * The Options of `values`, in the same order. Values that name no Option
   * are left out.
   */
  get selectedOptions(): Option[] {
    const { options, values } = this;

    return values.flatMap((value) => {
      return options.find((option) => option.value === value) ?? [];
    });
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

  override disconnectedCallback() {
    super.disconnectedCallback();

    // The browser closes its popover as it leaves the page, and doesn't say so.
    if (this.hasUpdated) {
      this.open = false;
    }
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
    const value = this.getAttribute('value');

    // Back to the Options that say they're selected unless there's an
    // initial `value`, the way a `<select>` is reset.
    this.#values = undefined;

    if (value !== null) {
      this.value = value;
    }

    this.#query = undefined;
    this.open = false;
    this.resetValidityFeedback();
    this.requestUpdate();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') {
      this.value = state;
    } else if (state instanceof FormData) {
      this.values = state
        .getAll(this.name)
        .filter((value): value is string => typeof value === 'string');
    } else {
      this.values = [];
    }

    this.#query = undefined;
    this.requestUpdate();
  }

  /**
   * Closes the listbox.
   */
  hide(): void {
    this.open = false;
  }

  override render() {
    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    //
    // `aria-activedescendant` is the exception. See the `activeOption` setter.
    //
    // The input is named by its label's `for`, which the lint rule can't see.
    // The listbox is never focused, so its keyboard is the input's.
    //
    /* eslint-disable lit-a11y/accessible-name, lit-a11y/click-events-have-key-events */
    return html`<label for="input" id="label" part="label">
        <!-- The label -->
        ${this.label}
      </label>

      ${when(this.multiple, () => this.#renderTags())}

      <input
        aria-autocomplete="list"
        aria-controls="listbox"
        aria-describedby=${this.multiple ? 'selected description' : 'description'}
        aria-expanded=${this.open ? 'true' : 'false'}
        aria-invalid=${this.#isShowValidationFeedback ? 'true' : 'false'}
        aria-readonly=${this.readonly ? 'true' : 'false'}
        autocomplete="off"
        data-test="input"
        id="input"
        part="input"
        placeholder=${ifDefined(this.placeholder)}
        role="combobox"
        type="text"
        value=${onServer(this.multiple ? '' : this.value)}
        ?disabled=${this.#isDisabled}
        ?readonly=${this.readonly}
        @blur=${this.#onInputBlur}
        @change=${this.#onInputChange}
        @click=${this.#onInputClick}
        @input=${this.#onInputInput}
        @keydown=${this.#onInputKeydown}
        ${ref(this.#inputElementRef)}
      />

      <!--
        "manual" rather than "auto". Focus never leaves the input while the
        listbox is open, so leaving the input is what dismisses it, and the
        input handles Escape. "auto" would close it on a click in the input,
        and close a consumer's other popovers when it opens.

        Its "mousedown" is cancelled so a click on an Option doesn't take focus
        from the input, which would close the listbox before the click lands.
      -->
      <div
        aria-busy=${this.busy ? 'true' : 'false'}
        aria-labelledby="label"
        aria-multiselectable=${this.multiple ? 'true' : 'false'}
        data-test="listbox"
        id="listbox"
        part="listbox"
        style=${styleMap(popupPosition(this))}
        popover="manual"
        role="listbox"
        @beforetoggle=${this.#onListboxBeforeToggle}
        @click=${this.#onListboxClick}
        @mousedown=${this.#onListboxMousedown}
        @toggle=${this.#onListboxToggle}
        ${ref(this.#listboxElementRef)}
      >
        ${this.#renderSpacer(this.#spacerBeforeElementRef)}

        <!-- The Options, in a popover beside the input -->
        <slot ${assertSlot([Option, OptionGroup])} ${ref(this.#slotElementRef)}>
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

      <div id="description" part="description">
        <!-- Text about the Combobox, and its validity message when it has one -->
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

  /**
   * Opens the listbox, unless there's nothing in it to choose: while it's
   * disabled, or when no Option matches what's typed and it isn't `busy`.
   */
  show(): void {
    this.open = true;
  }

  /**
   * Opens the listbox, as `show()` does. As a native input's, it throws without
   * a user gesture, or while it's disabled or read-only.
   */
  showPicker(): void {
    assertCanShowPicker({ isMutable: !this.#isDisabled && !this.readonly });
    this.show();
  }

  // As a native popover's `togglePopover(force)`: `true` only opens it,
  // `false` only closes it, and it returns whether it's open.
  toggle(force?: boolean): boolean {
    const isOpening = force ?? !this.open;

    if (isOpening) {
      this.show();
    } else {
      this.hide();
    }

    // It opens and closes in an update, which is run now rather than in a
    // microtask, so what's returned accounts for anything that kept it closed,
    // as a native popover's does.
    if (this.hasUpdated) {
      this.performUpdate();
    }

    return this.open;
  }

  override updated(changes: PropertyValues<this>) {
    const visible = this.#visible;

    // Sets rather than arrays, so thousands of Options aren't each searched
    // for among thousands.
    const visibleSet = new Set<Element>(visible);

    const selected = new Set(
      this.multiple ? this.selectedOptions : [this.selectedOption],
    );

    for (const option of this.options) {
      option.hidden = !visibleSet.has(option);
      option.selected = selected.has(option);
    }

    // A group with nothing left in it is hidden too, so its label isn't left
    // naming nothing.
    const parents = new Set(
      this.options.map(({ parentElement }) => parentElement),
    );

    for (const parent of parents) {
      if (parent instanceof OptionGroup) {
        parent.hidden = [...parent.children].every((child) => {
          return !visibleSet.has(child);
        });
      }
    }

    this.#updateText();

    if (changes.has('open')) {
      this.#togglePopover();
    }

    // Closing leaves nothing to point at. Filtering it out does too, which
    // OptionsController sees to.
    if (!this.open) {
      this.#options.activeOption = null;
    }

    this.#setState('busy', this.busy);
    this.#setState('disabled', this.#isDisabled);
    this.#setState('empty', visible.length === 0);
    this.#setState('open', this.open);
    this.#setState('readonly', this.readonly);
    const toggle = this.#toggleEvents.update(this.open);

    if (toggle) {
      this.dispatchEvent(new ToggleEvent('toggle', toggle));
    }

    this.#setState('required', this.required);
    this.#updateFormValue();
    this.#updateValidity();
    this.#setState('error', this.#isShowValidationFeedback);

    // Last, so it measures what's been shown and hidden.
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

    // Nothing to show, or nothing to choose from, or nothing that can be
    // chosen. While it's busy, the listbox stays open with nothing in it, so
    // its "loading" slot shows until what's loading is in.
    if (
      this.#isDisabled ||
      this.readonly ||
      (this.#visible.length === 0 && !this.busy)
    ) {
      this.open = false;
    }

    // The count waited for what was loading, which is in now.
    if (changes.has('busy') && !this.busy && this.#isAnnouncePending) {
      this.#isAnnouncePending = false;
      this.#announceResults();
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

  #announceTimeout?: ReturnType<typeof setTimeout>;

  // eslint-disable-next-line no-unused-private-class-members
  #ariaForwarding = new AriaForwarding(this, {
    target: () => this.#inputElementRef.value,
  });

  // It does its work through the host's lifecycle, so nothing calls it.
  #hasCustomValidity = false;

  // A consumer's `aria-*`, and Tooltip's, Popover's and Menu's, on the host.
  #inputElementRef = createRef<HTMLInputElement>();

  #internals: ElementInternals;

  #invalidEvent?: Event;

  // Whether a count of results is waiting for loading to finish.
  #isAnnouncePending = false;

  #listboxElementRef = createRef<HTMLDivElement>();

  #loadMore = new LoadMoreController(this, {
    // Disabled and read-only Comboboxes are never open.
    canLoad: () => this.open && !this.busy,
    count: () => this.options.length,
    // The popover, which scrolls its Options. It's in the top layer, out of
    // the way of anything else that scrolls, and it's what more is asked for
    // as the user scrolls.
    root: () => this.#listboxElementRef.value,
    onLoadMore: () => {
      this.dispatchEvent(
        new Event('loadmore', { bubbles: true, composed: true }),
      );
    },
  });

  // Selection is left off. What's selected follows `value`, which may be text
  // that matches no Option, so it's set in `updated()` instead. Options that
  // don't match what's been typed aren't shown, so they can't be active and
  // the arrow keys skip them.
  #options = new OptionsController(this, {
    activeDescendantElement: () => this.#inputElementRef.value,
    groupClass: OptionGroup,
    isDisabled: () => this.#isDisabled,
    isSelecting: false,
    isShown: (option) => this.#isVisible(option),
    onChange: () => {
      this.requestUpdate();
    },
    scrollIntoView: (option) => {
      this.#virtualizer.scrollIntoView(option);
    },
    slot: () => this.#slotElementRef.value,
  });

  // the input shows the value. Filters the Options while there's something.
  #query?: string;

  // What's been typed since the value was last committed, or `undefined` when
  #slotElementRef = createRef<HTMLSlotElement>();

  #spacerAfterElementRef = createRef<HTMLDivElement>();

  #spacerBeforeElementRef = createRef<HTMLDivElement>();

  #strings = new StringsController(this, comboboxStrings);

  #tags = new TagsController(this, {
    input: () => this.#inputElementRef.value,
    isDisabled: () => this.#isDisabled,
    isReadonly: () => this.readonly,
    label: (text) => this.removeLabel(text),
    onBlur: (event) => {
      this.#onBlur(event);
    },
    onRemove: (index) => {
      this.#remove(this.values[index]);
    },
  });

  #toggleEvents = new ToggleEvents();

  // What `values` was set to. Until it's set, the Options that say they're
  // `selected` are the values, the way a `<select>`'s are.
  #values?: string[];

  #virtualizer = new Virtualizer<Option>(this, {
    activeRow: () => this.#options.activeOption,
    groupClass: OptionGroup,
    isEnabled: () => this.virtual,
    rows: () => this.options,
    scroller: () => this.#listboxElementRef.value,
    shownRows: () => this.#visible,
    spacers: () => [
      this.#spacerBeforeElementRef.value,
      this.#spacerAfterElementRef.value,
    ],
  });

  // What a validation message is anchored to, so reporting validity takes
  // focus somewhere sensible.
  get #anchor() {
    return this.#inputElementRef.value;
  }

  // What's in the input, which is only read once there's an input to read.
  get #text() {
    /* v8 ignore next */
    return this.#inputElementRef.value?.value ?? '';
  }

  get #declaredOptions() {
    return this.options.filter((option) => option.hasAttribute('selected'));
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

  // The Options that match what's been typed. All of them until something is.
  get #visible() {
    return this.options.filter((option) => this.#isVisible(option));
  }

  #onInputBlur = (event: FocusEvent) => {
    this.#commit();
    this.open = false;
    this.#onBlur(event);
  };

  // "change" doesn't compose and never leaves the shadow root, but it's
  // stopped anyway so it's plain that the host's own is the only one.
  #onInputChange = (event: Event) => {
    event.stopPropagation();
  };

  #onInputClick = () => {
    this.open = true;
  };

  #onInputInput = (event: Event) => {
    // "input" composes, so it's stopped or it would escape the shadow root.
    // The host's own is dispatched when the value changes, not on every
    // keystroke.
    event.stopPropagation();

    this.#query = this.#text;
    this.activeOption = null;
    this.open = true;
    this.requestUpdate();

    // For loading Options that match what's typed, such as from a server.
    // Before the update, so a listener that sets `busy` keeps the listbox open
    // while what matches is on its way.
    this.dispatchEvent(new Event('search', { bubbles: true, composed: true }));

    // Once typing pauses, rather than on every keystroke, which would queue
    // up a count for each.
    clearTimeout(this.#announceTimeout);
    this.#isAnnouncePending = false;

    this.#announceTimeout = setTimeout(() => {
      // Not while results are loading, when the count would be of those that
      // are on their way out. It waits until they're in.
      if (this.busy) {
        this.#isAnnouncePending = true;
      } else {
        this.#announceResults();
      }
    }, announceDelay);
  };

  #onInputKeydown = (event: KeyboardEvent) => {
    // Enter, Escape and the arrows belong to an input method while it's
    // composing.
    if (isComposing(event)) {
      return;
    }

    // Enter still submits the form, as it does from a native read-only
    // input, and the other keys are the input's own. Nothing opens or
    // changes the value.
    if (this.readonly) {
      if (event.key === 'Enter') {
        submitForm(this.form);
      }

      return;
    }

    const options = this.#options;
    const active = options.activeOption;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); // Keep the caret where it is

      if (event.altKey) {
        this.open = event.key === 'ArrowDown';

        return;
      }

      // Opening starts on the selected Option, so the user picks up where
      // they left off. From nothing, ArrowUp starts at the end, the way the
      // APG has it.
      const selected = this.selectedOption;

      if (
        !this.open &&
        selected &&
        options.navigableOptions.includes(selected)
      ) {
        options.activeOption = selected;
      } else if (event.key === 'ArrowDown') {
        options.next();
      } else {
        options.previous();
      }

      this.open = true;

      return;
    }

    if (event.key === 'Enter') {
      // What's typed becomes a tag rather than submitting part-way through.
      const isAdding = this.multiple && this.#text !== '';

      if (!this.open && !isAdding) {
        this.#commit();
        submitForm(this.form);

        return;
      }

      event.preventDefault(); // So a form isn't submitted mid-choice

      if (active) {
        this.#select(active);
      } else {
        this.#commit();
      }

      // Left open when `multiple`, for the next one, unless there was nothing
      // to choose.
      this.open = this.multiple && this.open && (active !== null || isAdding);

      return;
    }

    // Left alone when there's nothing to close or clear, so a Dialog or
    // Drawer around it still closes.
    if (event.key === 'Escape' && (this.open || this.#text !== '')) {
      event.preventDefault();

      if (this.open) {
        this.open = false;

        return;
      }

      // The APG's second Escape. Rendering empties the input, now that it
      // shows the value again. With `multiple`, only what's typed is
      // cleared, rather than every tag at once.
      this.#query = undefined;

      if (!this.multiple) {
        this.#setValue('');
      }

      this.requestUpdate();

      return;
    }

    const input = this.#inputElementRef.value;

    const isAtStart = input?.selectionStart === 0 && input.selectionEnd === 0;

    if (this.multiple && event.key === 'Backspace' && this.#text === '') {
      const last = this.values.at(-1);

      if (last !== undefined) {
        event.preventDefault();
        this.#remove(last);
      }

      return;
    }

    // Not with a modifier, as Alt and Left are the browser's Back.
    if (
      this.multiple &&
      event.key === this.#tags.backKey &&
      !(event.altKey || event.ctrlKey || event.metaKey) &&
      isAtStart &&
      this.#tags.focusLast()
    ) {
      event.preventDefault();

      return;
    }

    // The caret moving means the user is back in the input.
    if (['ArrowLeft', 'ArrowRight', 'End', 'Home'].includes(event.key)) {
      options.activeOption = null;
    }
  };

  // The popover's own, dispatched again from the host, where a consumer can
  // cancel an opening, as on a native popover. Chromium lets the popover's
  // out of the shadow root, where Firefox and WebKit don't, so it's stopped
  // and there's only ever the host's.
  #onListboxBeforeToggle = (event: ToggleEvent) => {
    event.stopPropagation();

    const isCancelled = !this.dispatchEvent(
      new ToggleEvent('beforetoggle', {
        cancelable: event.cancelable,
        newState: event.newState,
        oldState: event.oldState,
      }),
    );

    if (isCancelled) {
      event.preventDefault();
    }
  };

  #onListboxClick = (event: MouseEvent) => {
    const option = this.options.find((option) => {
      return event.target instanceof Node && option.contains(event.target);
    });

    if (!option || option.disabled) {
      return;
    }

    this.#select(option);

    // Left open when `multiple`, for the next one.
    this.open = this.multiple;
  };

  #onListboxMousedown = (event: MouseEvent) => {
    event.preventDefault();
  };

  // Chromium lets the popover's own "toggle" out of the shadow root, where
  // Firefox and WebKit don't. The host dispatches its own instead.
  #onListboxToggle = (event: ToggleEvent) => {
    event.stopPropagation();
  };

  // Settles what's been typed into a value. See the class description.
  #announceResults() {
    announce(this.resultsLabel(this.#visible.length), { source: this });
  }

  #commit() {
    const query = this.#query;

    if (query === undefined) {
      return;
    }

    this.#query = undefined;

    const match = this.options.find(({ disabled, text }) => {
      return !disabled && text.toLowerCase() === query.trim().toLowerCase();
    });

    // Added rather than toggled when `multiple`, so text that names a tag
    // that's already there doesn't remove it.
    if (this.multiple) {
      const value = match?.value ?? (this.allowCustom ? query.trim() : '');

      if (value !== '' && !this.values.includes(value)) {
        this.#setValues([...this.values, value]);
      }
    } else if (match) {
      this.#select(match);
    } else if (query === '' || this.allowCustom) {
      this.#setValue(query);
    }

    this.requestUpdate();
  }

  #isVisible(option: Option) {
    const query = this.#query ?? '';
    const { filter } = this;

    return query === '' || filter(option, query);
  }

  // Only when focus leaves the Combobox. Moving between the input and the
  // tags is still being in it.
  #onBlur(event: FocusEvent) {
    const isInside =
      event.relatedTarget instanceof Node &&
      this.renderRoot.contains(event.relatedTarget);

    if (isInside) {
      return;
    }

    this.isBlurring = true;
    this.reportValidity();
    this.isBlurring = false;
  }

  // Focus stays where it is, or moves to the next tag, so nothing else says
  // the tag is gone.
  #remove(value?: string) {
    this.#setValues(this.values.filter((other) => other !== value));
    this.requestUpdate();

    if (value !== undefined) {
      const text = this.options.find((option) => option.value === value)?.text;
      announce(this.removedLabel(text ?? value), { source: this });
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

  #renderTags() {
    const selected = this.values.map((value) => {
      return {
        text: this.options.find((option) => option.value === value)?.text,
        value,
      };
    });

    // The input is described by the selected values' text rather than by the
    // tags, whose names each start with "Remove". A `hidden` element can still
    // describe one.
    return html`<span hidden id="selected">
        ${selected.map(({ text, value }) => text ?? value).join(', ')}
      </span>

      <div part="tags">
        <!--
          The tags
          @part tag - A selected value's button, which removes it
        -->
        ${this.#tags.render(
          selected.map(({ text, value }) => ({ text: text ?? value, value })),
        )}
      </div>`;
  }

  // Toggled when `multiple`, so choosing a selected Option again removes it.
  #select(option: Option) {
    this.#query = undefined;

    if (this.multiple) {
      this.#setValues(
        this.values.includes(option.value)
          ? this.values.filter((value) => value !== option.value)
          : [...this.values, option.value],
      );
    } else {
      this.#setValue(option.value);
    }

    this.requestUpdate();
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  // A value the user chose, with the events a native control dispatches.
  #setValue(value: string) {
    this.#setValues(value === '' ? [] : [value]);
  }

  #setValues(values: string[]) {
    const isChange =
      values.length !== this.values.length ||
      values.some((value, index) => value !== this.values[index]);

    if (!isChange) {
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

  #togglePopover() {
    const listbox = this.#listboxElementRef.value;

    /* v8 ignore next 3 */
    if (!listbox) {
      return;
    }

    const isOpen = listbox.matches(':popover-open');

    if (this.open && !isOpen) {
      listbox.showPopover();

      // A "beforetoggle" listener can keep it closed.
      this.open = listbox.matches(':popover-open');
    } else if (!this.open && isOpen) {
      listbox.hidePopover();
    }
  }

  #updateFormValue() {
    const isSubmittable = !this.#isDisabled && this.name !== '';

    if (!isSubmittable || !this.multiple) {
      this.#internals.setFormValue(isSubmittable ? this.value : null);

      return;
    }

    // One entry per value, the way a native `<select multiple>` submits.
    const data = new FormData();

    for (const value of this.values) {
      data.append(this.name, value);
    }

    this.#internals.setFormValue(data);
  }

  // What's typed is left alone until it's committed. Otherwise the input shows
  // the selected Option, and is kept in step with Options that are added or
  // renamed later. With `multiple` the tags show what's selected, so the input
  // is left empty for the next one.
  #updateText() {
    const input = this.#inputElementRef.value;

    /* v8 ignore next 3 */
    if (!input) {
      return;
    }

    if (this.#query === undefined) {
      input.value = this.multiple
        ? ''
        : (this.selectedOption?.text ?? this.value);
    }
  }

  #updateValidity() {
    // The consumer owns validity once they've set it themselves.
    if (this.#hasCustomValidity) {
      return;
    }

    if (
      this.required &&
      !this.readonly &&
      this.values.every((value) => value === '')
    ) {
      this.#internals.setValidity(
        { customError: Boolean(this.validityMessage), valueMissing: true },
        browserValidationMessage(this.allowCustom ? 'fill' : 'select'),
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
