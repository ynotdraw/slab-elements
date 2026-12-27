import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { styleMap } from 'lit/directives/style-map.js';
import { when } from 'lit/directives/when.js';
import { MutationObserver } from './library/browser-classes.js';
import afterReflection from './library/after-reflection.js';
import assertCanShowPicker from './library/assert-can-show-picker.js';
import browserValidationMessage from './library/browser-validation-message.js';
import isFormCheckingValidity from './library/is-form-checking-validity.js';
import handleLabelClicks from './library/label-click.js';
import popupPosition, {
  type PopupAlign,
  type PopupPlacement,
} from './library/popup-position.js';
import ToggleEvents from './library/toggle-events.js';
import {
  isInvalidCancelled,
  preventValidationBubble,
} from './library/validation-bubble.js';
import Tree from './tree.class.js';
import TreeItem from './tree.item.class.js';
import styles from './tree-select.styles.js';

/**
 * A tree select with no visual styles: a button that opens a Tree in a
 * popover, to select one or more of its Tree Items from, for choices that
 * nest, such as a category, a folder or a place.
 *
 * It's the APG's select-only combobox, with a `[role=tree]` for its popup in
 * place of a listbox, which `aria-haspopup="tree"` says. Focus stays on the
 * combobox the whole time. Its `aria-activedescendant` points at the active
 * Tree Item while it's open, so the user hears each one as they move through
 * them. It submits, resets, restores and validates the way a native
 * `<select>` does, with each selected Tree Item's `value`.
 *
 * Only Tree Items without children can be selected. One with children, or
 * that's `expandable`, is a branch to open: a click, Enter or Space expands or
 * collapses it.
 *
 * Closed, Enter, Space, the Down and Up arrows, Home and End open it, and Alt
 * with the Down arrow does too. Typing opens it and moves to the next Tree
 * Item whose label starts with what was typed. Open, the keys are a Tree's:
 * Down and Up move through the Tree Items that can be seen, Right expands
 * and Left collapses, and `*` expands every branch at the active one's level.
 * Enter, Space and a click select a Tree Item and close it, unless `multiple`
 * is set, where they toggle it and leave it open, with a multi-select Tree's
 * keys for selecting more. Tab selects the active Tree Item and closes it,
 * and Escape closes it without selecting anything. Alt with the Up arrow does
 * what Tab does, without moving focus.
 *
 * It opens on the first selected Tree Item, with its parents expanded so it
 * can be seen.
 *
 * The popover is anchored to the combobox with CSS anchor positioning, the
 * way Select's is. `placement` picks the side, `align` how it lines up with
 * the combobox, and `offset` how much farther away it sits.
 *
 * Style it through its parts and through `:state(disabled)`, `:state(error)`,
 * `:state(open)`, `:state(placeholder-shown)`, and `:state(required)`, and
 * each Tree Item through its own parts and states.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {PopupAlign} [align='center'] - How it lines up with the combobox: by their start edges, their centers, or their end edges. Above or below the combobox, "start" is the left in a left-to-right page and the right in a right-to-left one. Beside it, it's the top.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [instructions-label] - Describes the tree to screenreaders while it's `reorderable`, with the keys that move a Tree Item. "To move the active item…" in English when unset.
 * @attr {boolean} [multiple=false] - Lets more than one be selected at a time.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {number} [offset=0] - How many pixels farther from the combobox it sits, on top of any margin on `::part(popover)`.
 * @attr {boolean} [open=false] - Whether it's open. Set it to open or close it.
 * @attr {string} [placeholder] - Shown in place of a value when no Tree Item is selected.
 * @attr {PopupPlacement} [placement='bottom'] - The side of the combobox it opens on, when there's room. It flips when there isn't.
 * @attr {boolean} [reorderable=false] - Lets the user move Tree Items, by dragging them or with the keyboard.
 * @attr {boolean} [required=false] - Makes it invalid while it has no value, as `required` does a native control.
 * @attr {string} [value=''] - The value of the first selected and enabled Tree Item. Setting it selects the Tree Item with that value, and only that one. Not reflected, to match a native control.
 * @attr {boolean} [virtual=false] - Lays out only the Tree Items in or near view, for a tree with thousands. Give `::part(tree)` a block size so it scrolls. Tree Items are taken to be the same height as each other, and their `::part(group)` to add no height of its own.
 *
 * @slot {TreeItem}
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart combobox - What opens the Tree and shows what's selected
 * @csspart description - Text about the Tree Select, and its validity message when it has one
 * @csspart label - The label
 * @csspart popover - What the Tree opens in
 * @csspart tree - The Tree Items
 * @csspart validity-message - The validity message, which says why the value is invalid
 * @csspart value - The selected Tree Items' labels, or the placeholder when there are none
 *
 * @cssstate disabled - While it's disabled.
 * @cssstate error - While it's invalid and its validity message shows, which is once its validity is reported, as when its form is submitted.
 * @cssstate open - While it's open.
 * @cssstate placeholder-shown - While nothing is selected and its placeholder shows, as `:placeholder-shown` matches a native input's.
 * @cssstate required - While it's required, for styles such as an asterisk.
 *
 * @fires {ToggleEvent} beforetoggle - Before it opens or closes, as a `ToggleEvent` that doesn't bubble. Cancel it while it's opening to keep it closed.
 * @fires {Event} change - When the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} input - As the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} invalid - When a check finds its value invalid, as a native control's does. Cancel it to leave the validity message unshown, after a blur, a submit or `reportValidity()`, and focus where it is.
 * @fires {ToggleEvent} toggle - When it opens or closes, as a `ToggleEvent` with `oldState` and `newState` that doesn't bubble, as a popover's does. A Tree Item's own "toggle", as it expands or collapses, bubbles up through it too, so check that `target` is the Tree Select.
 *
 * @prop {string} defaultValue - The value it selects when none of its Tree Items has `selected`, and goes back to when its form resets. It's the `value` attribute, so setting it sets the attribute, and `value` with it.
 *
 * @readonly
 * @prop {HTMLFormElement | null} form - The form it belongs to, or `null`.
 *
 * @readonly
 * @prop {TreeItem[]} items - Every Tree Item, at every depth, in order.
 *
 * @readonly
 * @prop {NodeList} labels - The `<label>` elements associated with it, as a native control's `labels`: each `<label for>` that names its `id`, and a `<label>` around it.
 *
 * @prop {Announcement} movedLabel - What screenreaders are told when a Tree Item is moved, from its label, its parent's, or `null` at the top, and where it is among its siblings, from 1. "Roof moved to position 1 of 2 in Framing" and so on in English when unset.
 *
 * @readonly
 * @prop {TreeItem | null} selectedItem - The first selected Tree Item, or `null`.
 *
 * @readonly
 * @prop {TreeItem[]} selectedItems - Every selected Tree Item, at every depth, in order.
 *
 * @readonly
 * @prop {string} validationMessage - What's wrong, as the validity message says it: the message given to `setCustomValidity()` or `setValidity()`, or else the browser's own. Empty while it's valid.
 *
 * @readonly
 * @prop {ValidityState} validity - Its `ValidityState`, as a native control's.
 *
 * @prop {string[]} values - The value of every selected and enabled Tree Item, at every depth, in the order they appear. Setting it selects the Tree Items with those values, and only those, including ones that are added later, such as children loaded when their parent expands.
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
 * @method hide - Closes it.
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
 * @method show - Opens it.
 * @method showPicker - Opens it, as `show()` does. As a native select's, it throws without a user gesture, or while it's disabled.
 *
 * @method toggle - Opens it when it's closed, and closes it when it's open, as a native popover's `togglePopover()` does. `true` only opens it and `false` only closes it. Returns whether it's open.
 * @param {boolean} [force]
 * @returns boolean
 */
export default class TreeSelect extends Tree {
  static formAssociated = true;

  /**
   * Names it. It's the accessible name, and the visible label where there is
   * one.
   */
  @property({ reflect: true })
  override label?: string;

  @property({ reflect: true, type: Boolean })
  disabled = false;

  @property({ attribute: 'hide-label', reflect: true, type: Boolean })
  hideLabel = false;

  @property({ reflect: true, useDefault: true })
  name = '';

  @property({ reflect: true, type: Boolean })
  open = false;

  /**
   * Shown in place of a value when no Tree Item is selected.
   */
  @property({ reflect: true })
  placeholder?: string;

  /**
   * The side of the combobox it opens on, when there's room. It flips when
   * there isn't.
   */
  @property({ reflect: true, useDefault: true })
  placement: PopupPlacement = 'bottom';

  /**
   * How it lines up with the combobox: by their start edges, their centers, or
   * their end edges. Above or below the combobox, "start" is the left in a
   * left-to-right page and the right in a right-to-left one. Beside it, it's
   * the top.
   */
  @property({ reflect: true, useDefault: true })
  align: PopupAlign = 'center';

  /**
   * How many pixels farther from the combobox it sits, on top of any margin on
   * `::part(popover)`.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  offset = 0;

  @property({ reflect: true, type: Boolean })
  required = false;

  /**
   * The value of the first selected and enabled Tree Item. Setting it selects
   * the Tree Item with that value, and only that one. Not reflected, to match
   * a native control.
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
   * The value it selects when none of its Tree Items has `selected`, and goes
   * back to when its form resets. It's the `value` attribute, so setting it
   * sets the attribute, and `value` with it.
   *
   * @default ''
   */
  @property({ attribute: false })
  get defaultValue(): string {
    return this.getAttribute('value') ?? '';
  }

  set defaultValue(value: string) {
    this.setAttribute('value', value);
  }

  @property({ attribute: 'custom-validity' })
  customValidity?: string;

  /** @internal For Slab's own subclasses. Not public API. */
  protected override readonly isTreeFocusable: boolean = false;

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
   * The value of every selected and enabled Tree Item, at every depth, in the
   * order they appear. Setting it selects the Tree Items with those values,
   * and only those, including ones that are added later, such as children
   * loaded when their parent expands.
   *
   * @default []
   */
  get values(): string[] {
    return this.#selectedEnabledItems.map(({ value }) => value);
  }

  set values(values: string[]) {
    this.#pendingValues = values;
    this.#isRestored = false;
    this.#selectValues(values);
  }

  /** @internal For Slab's own subclasses. Not public API. */
  protected override get activeDescendantElement(): HTMLElement | undefined {
    return this.#comboboxElementRef.value;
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

  /** @internal For Slab's own subclasses. Not public API. */
  protected override dispatchChange(): void {
    // The user chose something, so `values` from before no longer applies to
    // Tree Items added later.
    this.#pendingValues = undefined;
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    super.dispatchChange();
  }

  override firstUpdated(changes: PropertyValues) {
    super.firstUpdated(changes);

    // Its Tree Items can only be found once its slot is rendered, so a `value`
    // set before then is selected now.
    this.#onItemConnected();
  }

  override focus(options?: FocusOptions) {
    this.#comboboxElementRef.value?.focus(options);
  }

  formDisabledCallback(isDisabled: boolean): void {
    afterReflection(() => {
      this.isFormDisabled = isDisabled;
    });
  }

  formResetCallback(): void {
    // Back to what each Tree Item says, or else to the initial `value`, as a
    // Select resets.
    for (const item of this.items) {
      item.selected = item.hasAttribute('selected');
    }

    const value = this.getAttribute('value');

    this.#pendingValues = undefined;

    if (value !== null && !this.#isSelectionDeclared) {
      this.values = [value];
    }

    this.resetValidityFeedback();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') {
      this.#restore([state]);
    } else if (state instanceof FormData) {
      this.#restore(
        state
          .getAll(this.name)
          .filter((value): value is string => typeof value === 'string'),
      );
    } else {
      this.#restore([]);
    }
  }

  hide(): void {
    if (this.#isPopoverOpen) {
      this.#popoverElementRef.value?.hidePopover();

      // Now rather than on "toggle", which is queued.
      this.open = false;
    }
  }

  /** @internal For Slab's own subclasses. Not public API. */
  protected override isActiveDescendantShown(): boolean {
    return this.#isPopoverOpen;
  }

  /**
   * @internal For Slab's own subclasses. Not public API. Only a Tree Item
   * without children can be selected. One with them is a branch to open.
   */
  protected override isSelectable(item: TreeItem): boolean {
    return !item.disabled && !item.privateIsParent;
  }

  override render() {
    // The combobox is a `<div>` rather than a `<button>`, and the label a
    // `<span>`, for the reasons Select gives. The popover's "mousedown" is
    // cancelled so a click on a Tree Item doesn't take focus from the
    // combobox. The tree is never focused, so its keyboard is the combobox's.
    //
    /* eslint-disable lit-a11y/click-events-have-key-events */
    return html`<span id="label" part="label" @click=${this.#onLabelClick}>
        <!-- The label -->
        ${this.label}
      </span>

      <div
        aria-controls="tree"
        aria-describedby="description"
        aria-disabled=${this.#isDisabled ? 'true' : 'false'}
        aria-expanded=${this.open ? 'true' : 'false'}
        aria-haspopup="tree"
        aria-invalid=${this.#isShowValidationFeedback ? 'true' : 'false'}
        aria-labelledby="label"
        aria-required=${this.required ? 'true' : 'false'}
        part="combobox"
        role="combobox"
        tabindex=${ifDefined(this.#isDisabled ? undefined : 0)}
        @blur=${this.#onComboboxBlur}
        @click=${this.#onComboboxClick}
        @keydown=${this.#onComboboxKeydown}
        @pointerdown=${this.#onComboboxPointerDown}
        ${ref(this.#comboboxElementRef)}
      >
        <!-- What opens the Tree and shows what's selected -->
        <span part="value">
          <!-- The selected Tree Items' labels, or the placeholder when there are none -->
          ${
            this.#isPlaceholderShown
              ? this.placeholder
              : this.#selectedEnabledItems.map(({ text }) => text).join(', ')
          }
        </span>
      </div>

      <div
        part="popover"
        style=${styleMap(popupPosition(this))}
        popover="auto"
        @beforetoggle=${this.#onPopoverBeforeToggle}
        @click=${this.#onPopoverClick}
        @mousedown=${this.#onPopoverMouseDown}
        @toggle=${this.#onPopoverToggle}
        ${ref(this.#popoverElementRef)}
      >
        <!-- What the Tree opens in -->
        ${this.renderTree()}
      </div>

      <div id="description" part="description">
        <!-- Text about the Tree Select, and its validity message when it has one -->
        <slot name="description">
          <!-- @type {Element | string} -->
        </slot>

        ${when(
          this.#isShowValidationFeedback && this.validationMessage,
          () =>
            html`<span part="validity-message">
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
      this.#comboboxElementRef.value,
    );
  }

  setValidity(flags?: ValidityStateFlags, message?: string): void {
    // From here on the consumer owns validity, so `required` stops setting it.
    this.#hasCustomValidity = true;
    this.validityMessage = message;

    this.#internals.setValidity(flags, ' ', this.#comboboxElementRef.value);
  }

  show(): void {
    const popover = this.#popoverElementRef.value;

    // Before it's rendered there's no popover to open, and `open` set then is
    // acted on once there is.
    if (!popover || this.#isPopoverOpen || this.#isDisabled) {
      return;
    }

    // Only an element can be a `source`. It makes the combobox the popover's
    // implicit anchor.
    popover.showPopover({ source: this.#comboboxElementRef.value });

    // A "beforetoggle" listener can keep it closed.
    if (!this.#isPopoverOpen) {
      return;
    }

    // Now rather than on "toggle", which is queued.
    this.open = true;

    // From the first selected Tree Item, with its parents expanded so it can
    // be seen, so the user starts where they left off.
    const selected = this.#selectedEnabledItems.at(0);

    for (
      let parent = selected?.parentElement;
      parent instanceof TreeItem;
      parent = parent.parentElement
    ) {
      parent.expanded = true;
    }

    this.activeItem = selected ?? this.navigableItems.at(0) ?? this.activeItem;
  }

  /**
   * Opens it, as `show()` does. As a native select's, it throws without a user
   * gesture, or while it's disabled.
   */
  showPicker(): void {
    assertCanShowPicker({ isMutable: !this.#isDisabled });
    this.show();
  }

  // As a native popover's `togglePopover(force)`: `true` only opens it,
  // `false` only closes it, and it returns whether it's open.
  toggle(force?: boolean): boolean {
    const isOpening = force ?? !this.#isPopoverOpen;

    if (isOpening) {
      this.show();
    } else {
      this.hide();
    }

    return this.#isPopoverOpen;
  }

  // Untyped because `isFormDisabled` is private, and `PropertyValues<this>`
  // only knows public keys.
  override updated(changes: PropertyValues) {
    super.updated(changes as PropertyValues<this>);

    // The popover can't be opened before it's rendered, so an `open` set
    // before then is acted on here.
    if (changes.has('open')) {
      if (this.open) {
        this.show();
      } else {
        this.hide();
      }

      this.open = this.#isPopoverOpen;
    }

    if (changes.has('disabled') || changes.has('isFormDisabled')) {
      this.#setState('disabled', this.#isDisabled);

      // A disabled Tree Select can't be left open.
      if (this.#isDisabled) {
        this.hide();
      }

      this.#updateFormValue();
    }

    if (changes.has('required')) {
      this.#setState('required', this.required);
      this.#updateValidity();
    }

    if (changes.has('name')) {
      this.#updateFormValue();
    }

    this.#setState('error', this.#isShowValidationFeedback);
    this.#setState('open', this.open);
    const toggle = this.#toggleEvents.update(this.open);

    if (toggle) {
      this.dispatchEvent(new ToggleEvent('toggle', toggle));
    }

    this.#setState('placeholder-shown', this.#isPlaceholderShown);
  }

  override willUpdate(changes: PropertyValues) {
    super.willUpdate(changes);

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

    // Tree Items say when what it submits may have changed.
    this.addEventListener('private-disabled-change', this.#sync);
    this.addEventListener('private-selected-change', this.#sync);
    this.addEventListener('private-value-change', this.#sync);

    // A Tree Item that's just been rendered, such as a child loaded when its
    // parent expanded, may be one `values` asked for.
    this.addEventListener('private-connected', this.#onItemConnected);

    // One that's been removed takes its value with it. Watched for rather than
    // left to "slotchange", which a nested one's parent keeps to itself.
    new MutationObserver(this.#sync).observe(this, {
      childList: true,
      subtree: true,
    });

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

  #comboboxElementRef = createRef<HTMLDivElement>();

  #hasCustomValidity = false;

  #internals: ElementInternals;

  #invalidEvent?: Event;

  #isOpenOnComboboxPointerDown = false;

  // Whether `#pendingValues` came from the browser rather than from `values`.
  #isRestored = false;

  // What `values` was last set to, until the user selects something, so Tree
  // Items added later with those values are selected too.
  #pendingValues?: string[];

  #popoverElementRef = createRef<HTMLDivElement>();

  #toggleEvents = new ToggleEvents();

  get #isDisabled() {
    return this.disabled || this.isFormDisabled;
  }

  get #isPlaceholderShown() {
    return (
      typeof this.placeholder === 'string' &&
      this.#selectedEnabledItems.length === 0
    );
  }

  get #isPopoverOpen() {
    return this.#popoverElementRef.value?.matches(':popover-open') ?? false;
  }

  // Whether a Tree Item says it's selected, which wins over `values`, as an
  // Option does over a Select's.
  get #isSelectionDeclared() {
    return this.items.some((item) => item.hasAttribute('selected'));
  }

  get #isShowValidationFeedback() {
    return (
      !this.#isDisabled &&
      !this.validity.valid &&
      this.hasReportedValidityOrSubmitted
    );
  }

  get #selectedEnabledItems() {
    return this.selectedItems.filter(({ disabled }) => !disabled);
  }

  #onComboboxBlur = () => {
    // Focus never leaves the combobox for the popover, so a blur means the
    // user is done with both.
    this.hide();

    this.isBlurring = true;
    this.reportValidity();
    this.isBlurring = false;
  };

  #onComboboxClick = () => {
    // A click comes after light dismiss has already closed the popover on
    // "pointerup", the same as with Select. Toggling here would open it
    // straight back up, so what counts is whether it was open when the
    // pointer went down.
    const isOpen = this.#isOpenOnComboboxPointerDown || this.#isPopoverOpen;

    this.#isOpenOnComboboxPointerDown = false;

    if (isOpen) {
      this.hide();
    } else {
      this.show();
    }
  };

  #onComboboxKeydown = (event: KeyboardEvent) => {
    const isOpen = this.#isPopoverOpen;

    if (event.altKey && event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent page scroll
      this.show();

      return;
    }

    if (event.altKey && event.key === 'ArrowUp') {
      event.preventDefault(); // Prevent page scroll

      if (isOpen) {
        this.#selectActive();
        this.hide();
      }

      return;
    }

    if (event.key === 'Escape' && isOpen) {
      // So the browser doesn't also take it as a request to close something
      // further out, like a dialog the Tree Select is in.
      event.preventDefault();
      this.hide();

      return;
    }

    // Not cancelled, so focus still moves on.
    if (event.key === 'Tab' && isOpen) {
      this.#selectActive();
      this.hide();

      return;
    }

    if (isOpen) {
      const active = this.activeItem;

      // Space is typeahead while the user is typing a label.
      const isChoosing =
        (event.key === 'Enter' || (event.key === ' ' && !this.isTyping)) &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey;

      this.handleKeydown(event);

      // Choosing a Tree Item closes it, even one that was already selected,
      // the way choosing an option again closes a native `<select>`. Not a
      // branch, which Enter expands or collapses, and not a Space that was
      // typed as part of a label.
      if (
        isChoosing &&
        !this.multiple &&
        active &&
        this.isSelectable(active) &&
        active.selected
      ) {
        this.hide();
      }

      return;
    }

    // Modifiers are left alone, other than the ones above, so the browser's
    // and the operating system's shortcuts still work.
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
      event.preventDefault(); // Prevent page scroll and form submission
      this.show();

      return;
    }

    // Typing opens it, so the user sees where typeahead lands, and Home and
    // End open it on the first or last Tree Item.
    if (
      [...event.key].length === 1 ||
      event.key === 'Home' ||
      event.key === 'End'
    ) {
      this.show();
      this.handleKeydown(event);
    }
  };

  #onComboboxPointerDown = () => {
    this.#isOpenOnComboboxPointerDown = this.#isPopoverOpen;
  };

  #onItemConnected = () => {
    if (
      this.#pendingValues &&
      (this.#isRestored || !this.#isSelectionDeclared)
    ) {
      this.#selectValues(this.#pendingValues);
    }
  };

  // Dispatched again from the host, where a consumer can cancel an opening,
  // as on a native popover.
  #onPopoverBeforeToggle = (event: ToggleEvent) => {
    // Chromium lets the popover's own "beforetoggle" out of the shadow root,
    // where Firefox and WebKit don't. Stopped so there's only ever the host's.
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

  // After the Tree's own click, which has selected the Tree Item by now.
  // Choosing one closes it, even one that was already selected, as with a
  // native `<select>`. Not a branch, which a click expands or collapses.
  #onPopoverClick = (event: MouseEvent) => {
    const item = event
      .composedPath()
      .find((target): target is TreeItem => target instanceof TreeItem);

    if (item && !this.multiple && this.isSelectable(item) && item.selected) {
      this.hide();
    }
  };

  #onPopoverMouseDown = (event: MouseEvent) => {
    event.preventDefault();
  };

  #onPopoverToggle = (event: ToggleEvent) => {
    // Chromium lets the popover's own "toggle" out of the shadow root, where
    // Firefox and WebKit don't. The host dispatches its own instead.
    event.stopPropagation();

    // From the popover rather than the event's `newState`. "toggle" is
    // queued, so the popover may have changed again since.
    this.open = this.#isPopoverOpen;
  };

  // The browser restores values before its Tree Items can be found, and what
  #sync = () => {
    this.#updateFormValue();
    this.#updateValidity();
    this.requestUpdate('value');
  };

  // Nothing for a disabled one, as for a native select's label.
  #onLabelClick() {
    if (!this.#isDisabled) {
      this.focus();
    }
  }

  // the user had chosen wins over the ones that say they're selected.
  #restore(values: string[]) {
    this.values = values;
    this.#isRestored = true;
  }

  // What Tab and Alt with the Up arrow do when open: select the active Tree
  // Item, and dispatch "input" and "change" if that changed anything. Not when
  // `multiple`, where choosing is toggling, and leaving shouldn't.
  #selectActive() {
    const active = this.activeItem;

    if (
      !this.multiple &&
      active &&
      this.isSelectable(active) &&
      !active.selected
    ) {
      // The Tree deselects the rest.
      active.selected = true;
      this.dispatchChange();
    }
  }

  // Any that can be selected, at every depth, whether or not it can be seen.
  // Only the first unless `multiple`.
  #selectValues(values: string[]) {
    let isOneSelected = false;

    for (const item of this.items) {
      const isSelected: boolean =
        !item.privateIsParent &&
        values.includes(item.value) &&
        (this.multiple || !isOneSelected);

      item.selected = isSelected;
      isOneSelected ||= isSelected;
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
    // Empty values count toward the Tree Select, but there's nothing to
    // submit.
    const values = this.values.filter((value) => value !== '');

    if (this.name === '' || this.#isDisabled) {
      this.#internals.setFormValue(null);

      return;
    }

    // One entry per value, the way a native `<select multiple>` submits.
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
        browserValidationMessage('select'),
        this.#comboboxElementRef.value,
      );

      return;
    }

    // A message from `setCustomValidity()` keeps it invalid, or the next update
    // would clear it.
    if (this.validityMessage) {
      this.#internals.setValidity(
        { customError: true },
        ' ',
        this.#comboboxElementRef.value,
      );

      return;
    }

    this.#internals.setValidity({});
  }
}
