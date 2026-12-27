import {
  html,
  isServer,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { when } from 'lit/directives/when.js';
import announce from './library/announce.js';
import isComposing from './library/is-composing.js';
import StringsController, { autocompleteStrings } from './library/strings.js';
import Listbox from './listbox.class.js';
import Option from './option.class.js';
import OptionGroup from './option-group.class.js';
import styles from './autocomplete.styles.js';

// How long typing has to pause before the number of results is announced.
const announceDelay = 500;

/**
 * A search input that filters a Listbox below it as it's typed into, with no
 * visual styles and no popup.
 *
 * It's Listbox, so everything a Listbox does it does too: one Option selected
 * or, with `multiple`, any number, `value` and `values`, the form value,
 * `required` and validity, Option Groups, `virtual`, and "loadmore" with
 * `busy`. What it adds is the input above the Options, which keeps focus.
 * It's the APG's editable combobox with list autocomplete, the way Combobox
 * has it, except that the listbox is always shown rather than in a popover,
 * and what's typed only filters the Options. It never becomes the value. Use
 * it where the Options should stay in view, such as in a Popover for picking
 * labels, or in a panel of filters.
 *
 * The input is a `<input role="combobox">` named by the label, and points at
 * the active Option with `aria-activedescendant`. Read or set it with
 * `activeOption`.
 *
 * Typing filters the Options by `filter`, a case-insensitive substring of each
 * Option's text unless it's replaced, and makes the first one left the active
 * one. An Option that doesn't match is hidden, and so is an Option Group with
 * none left. With none left at all, the listbox is hidden too, the host
 * matches `:state(empty)`, and whatever is slotted into `empty` is shown.
 * Once typing pauses, screenreaders are told how many Options are left, by
 * `resultsLabel`, or with none left, the text slotted into `empty` when there
 * is some.
 *
 * ArrowDown and ArrowUp move the active Option, stopping at each end and
 * skipping disabled Options, and with `multiple`, Shift with either toggles as
 * it moves, as in a Listbox. Enter and a click select the active Option, or
 * toggle it with `multiple`. Escape empties the input, when there's something
 * in it. Space, Home, End and the other caret keys stay the input's.
 *
 * The input's own "input" and "change" are stopped, so the host's are about
 * its value, as a Listbox's are. It dispatches "search" as `query` changes
 * instead, so Options can be fetched as the user types. Set `filter` to one
 * that always returns `true` to show the Options you give it as they are.
 *
 * Style it through its parts and through `:state(empty)` and Listbox's states,
 * and each Option through `:state(active)`, `:state(disabled)`, and
 * `:state(selected)`.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {boolean} [busy=false] - More is loading. A screenreader waits until it's unset, as `aria-busy` says, and the `loading` slot shows at the end. "loadmore" isn't dispatched while it's set.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [instructions-label] - Describes the listbox to screenreaders while it's `reorderable`, with the keys that move an Option. "To move the active item…" in English when unset.
 * @attr {boolean} [multiple=false] - Lets more than one be selected at a time.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {string} [placeholder] - Shown in the input while it's empty, as a native input's `placeholder`. It's a hint, not a label.
 * @attr {boolean} [reorderable=false] - Lets the user move Options, by dragging them or with the keyboard.
 * @attr {boolean} [required=false] - Makes it invalid while it has no value, as `required` does a native control.
 * @attr {string} [value=''] - The value of the first selected and enabled Option. Setting it selects the Option with that value, and only that one. Not reflected, to match a native control.
 * @attr {boolean} [virtual=false] - Lays out only the Options in or near view, for a Listbox with thousands. Give `::part(listbox)` a block size so it scrolls. Options are taken to be the same height as each other.
 *
 * @slot {Option | OptionGroup}
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [empty] - Shown when no Option matches what's been typed, such as "No results"
 * @slot {Element | string} [loading] - Shown at the end while it's `busy`, such as a spinner or “Loading…”. It's hidden from the accessibility tree, where `aria-busy` says it's loading.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart description - Text about the Listbox, and its validity message when it has one
 * @csspart empty - Shows the "empty" slot when no Option matches
 * @csspart input - The input that filters the Options
 * @csspart label - The label
 * @csspart listbox - The Options
 * @csspart loading - Around the `loading` slot, at the end while it's `busy`
 * @csspart validity-message - The validity message, which says why the value is invalid
 *
 * @cssstate busy - While it's `busy`, loading more.
 * @cssstate disabled - While it's disabled.
 * @cssstate empty - While no Option matches what the user typed and none are loading, for a "no results" message of your own.
 * @cssstate error - While it's invalid and its validity message shows, which is once its validity is reported, as when its form is submitted.
 * @cssstate required - While it's required, for styles such as an asterisk.
 *
 * @fires {Event} change - When the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} input - As the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} invalid - When a check finds its value invalid, as a native control's does. Cancel it to leave the validity message unshown, after a blur, a submit or `reportValidity()`, and focus where it is.
 * @fires {Event} loadmore - When the end of it nears the user's view, while it isn't `busy`, for loading more. Set `busy` while you load, and add nothing when there's nothing more.
 * @fires {Event} search - When `query` changes, as the user types or Escape empties the input, for loading the Options that match it, such as from a server.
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
 * @prop {MovedAnnouncement} movedLabel - What screenreaders are told when an Option is moved, from its text and where it is among its siblings, from 1. "Apple moved to position 2 of 3" and so on in English when unset.
 *
 * @readonly
 * @prop {Option[]} options - Its Options, in order.
 *
 * @readonly
 * @prop {string} query - What's been typed into the input, which `filter` is given.
 *
 * @prop {(count: number) => string} resultsLabel - What screenreaders are told once typing pauses, from how many Options are left. "No results", "1 result" and so on in English when unset. With none left, whatever is slotted into `empty` is told instead, if anything is.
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
export default class Autocomplete extends Listbox {
  /**
   * Whether an Option matches what's been typed. A case-insensitive substring
   * of its text by default.
   */
  @property({ attribute: false })
  filter: (option: Option, query: string) => boolean = (option, query) => {
    return option.text.toLowerCase().includes(query.toLowerCase());
  };

  /**
   * Shown in the input while it's empty, as a native input's `placeholder`.
   * It's a hint, not a label.
   */
  @property({ reflect: true })
  placeholder?: string;

  /** @internal For Slab's own subclasses. Not public API. */
  protected override readonly isListboxFocusable: boolean = false;

  /**
   * What screenreaders are told once typing pauses, from how many Options are
   * left. "No results", "1 result" and so on in English when unset. With none
   * left, whatever is slotted into `empty` is told instead, if anything is.
   */
  @property({ attribute: false })
  resultsLabel: (count: number) => string = (count) =>
    this.#strings.value.autocompleteResults(count);

  /**
   * The Option the user is on, which Enter selects. It's pointed at rather
   * than focused, so focus stays in the input.
   *
   * @default null
   */
  override get activeOption(): Option | null {
    return super.activeOption;
  }

  override set activeOption(option: Option | null) {
    super.activeOption = option;
  }

  /**
   * What's been typed into the input, which `filter` is given.
   *
   * @default ''
   */
  get query(): string {
    return this.#query;
  }

  /** @internal For Slab's own subclasses. Not public API. */
  protected override get focusElement(): HTMLElement | undefined {
    return this.#inputElementRef.value;
  }

  /** @internal For Slab's own subclasses. Not public API. */
  protected override isOptionShown(option: Option): boolean {
    return this.#query === '' || this.filter(option, this.#query);
  }

  /** @internal For Slab's own subclasses. Not public API. */
  protected override renderAfterListbox(): unknown {
    return html`<div data-test="empty" part="empty">
      <!-- Shows the "empty" slot when no Option matches -->
      ${when(
        this.#isEmpty,
        () =>
          html`<slot name="empty">
            <!--
              Shown when no Option matches what's been typed, such as "No results"
              @type {Element | string}
            -->
          </slot>`,
      )}
    </div>`;
  }

  // ARIA goes on attributes, as it does on Listbox, so Playwright and Axe can
  // test it. `aria-activedescendant` is the exception, which Listbox sets as
  // an element because its IDREF couldn't reach the slotted Options.
  /** @internal For Slab's own subclasses. Not public API. */
  protected override renderBeforeListbox(): unknown {
    return html`<input
      aria-autocomplete="list"
      aria-controls="listbox"
      aria-describedby=${
        this.reorderable ? 'description instructions' : 'description'
      }
      aria-expanded=${this.#isEmpty ? 'false' : 'true'}
      aria-invalid=${this.isShowingValidityFeedback ? 'true' : 'false'}
      aria-labelledby="label"
      aria-required=${this.required ? 'true' : 'false'}
      autocomplete="off"
      data-test="input"
      part="input"
      placeholder=${ifDefined(this.placeholder)}
      role="combobox"
      spellcheck="false"
      type="text"
      ?disabled=${this.isEffectivelyDisabled}
      @blur=${this.#onInputBlur}
      @change=${this.#onInputChange}
      @focus=${this.#onInputFocus}
      @input=${this.#onInputInput}
      @keydown=${this.#onInputKeydown}
      ${ref(this.#inputElementRef)}
    />`;
  }

  override updated(changes: PropertyValues) {
    const visible = this.#visible;

    // A set rather than an array, so thousands of Options aren't each searched
    // for among thousands.
    const visibleSet = new Set<Element>(visible);

    for (const option of this.options) {
      option.hidden = !visibleSet.has(option);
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

    super.updated(changes);

    // Options that have just arrived, such as from a "search" listener,
    // leave the first match active once there's a query to match.
    if (this.#query !== '' && !this.activeOption) {
      this.#activateFirst();
    }

    if (this.#isEmpty) {
      this.internals.states.add('empty');
    } else {
      this.internals.states.delete('empty');
    }
  }

  // Functional styles go in here rather than in `styles`, so a subclass that
  // sets its own `styles` keeps them.
  protected static override finalizeStyles(
    subclassStyles: CSSResultGroup = [],
  ): CSSResultOrNative[] {
    return super.finalizeStyles([styles, subclassStyles]);
  }

  #announceTimeout?: ReturnType<typeof setTimeout>;

  #inputElementRef = createRef<HTMLInputElement>();

  #query = '';

  #strings = new StringsController(this, autocompleteStrings);

  // Nothing matches and nothing more is on its way. A server doesn't know
  // what's in it, so it's not said to be empty there.
  get #isEmpty() {
    return !isServer && this.#visible.length === 0 && !this.busy;
  }

  // The Options that match what's been typed. All of them until something is.
  get #visible() {
    return this.options.filter((option) => this.isOptionShown(option));
  }

  #onInputBlur = () => {
    this.handleBlur();
  };

  // "change" doesn't compose and never leaves the shadow root, but it's
  // stopped anyway so it's plain that the host's own is the only one.
  #onInputChange = (event: Event) => {
    event.stopPropagation();
  };

  #onInputFocus = () => {
    this.handleFocus();
  };

  #onInputInput = (event: Event) => {
    // "input" composes, so it's stopped or it would escape the shadow root.
    // The host's own is about its value, as a Listbox's is.
    event.stopPropagation();

    /* v8 ignore next */
    this.#setQuery(this.#inputElementRef.value?.value ?? '');
  };

  #onInputKeydown = (event: KeyboardEvent) => {
    // Enter and the arrows belong to an input method while it's composing.
    if (isComposing(event)) {
      return;
    }

    // Before the input's own keys, since they move the active Option, and put
    // back a dragged one, wherever the caret is.
    if (this.handleReorderKeydown(event)) {
      return;
    }

    const isModified = event.altKey || event.ctrlKey || event.metaKey;

    if (isModified) {
      return;
    }

    if (event.key === 'Escape' && this.#query !== '') {
      // So a Dialog or Popover it's in stays open, and only the input empties.
      event.preventDefault();
      event.stopPropagation();

      /* v8 ignore next 3 */
      if (this.#inputElementRef.value) {
        this.#inputElementRef.value.value = '';
      }

      this.#setQuery('');

      return;
    }

    // The rest are the input's, so typing, Space and the caret keys work as
    // they do in any input.
    if (['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) {
      this.handleKeydown(event);
    }
  };

  // The first match, so Enter selects the best one.
  #activateFirst() {
    this.activeOption =
      this.options.find((option) => {
        return !option.disabled && this.isOptionShown(option);
      }) ?? null;
  }

  #setQuery(query: string) {
    this.#query = query;

    // Back to the first match, now that what matches has changed.
    this.#activateFirst();
    this.requestUpdate();

    // For loading Options that match what's typed, such as from a server.
    // Before the update, so a listener that sets `busy` is rendered with it.
    this.dispatchEvent(new Event('search', { bubbles: true, composed: true }));

    // Once typing pauses, rather than on every keystroke, which would queue
    // up a count for each.
    clearTimeout(this.#announceTimeout);

    this.#announceTimeout = setTimeout(() => {
      const count = this.#visible.length;

      // Its own words for there being none, when it has some. A live region
      // around the slot isn't announced when the slot is filled, so they're
      // told rather than left to one.
      const empty = [...this.querySelectorAll(':scope > [slot="empty"]')]
        .map(({ textContent }) => textContent)
        .join(' ')
        .replaceAll(/\s+/g, ' ')
        .trim();

      announce(count === 0 && empty ? empty : this.resultsLabel(count), {
        source: this.#inputElementRef.value,
      });
    }, announceDelay);
  }
}
