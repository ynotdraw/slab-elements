import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { styleMap } from 'lit/directives/style-map.js';
import { when } from 'lit/directives/when.js';
import LitElement from './library/lit-element.js';
import slab from './library/version.js';
import afterReflection from './library/after-reflection.js';
import AriaForwarding from './library/aria-forwarding.js';
import { parse, toHex } from './library/color.js';
import CustomValidity from './library/custom-validity.js';
import handleLabelClicks from './library/label-click.js';
import required from './library/required.js';
import RovingTabindex from './library/roving-tabindex.js';
import styles from './color-swatch-picker.styles.js';

/**
 * Swatches to pick a color from, with no visual styles. It's one of the parts
 * Color Picker is made of, for a picker of your own, beside Color Area, Color
 * Slider and Color Wheel, or on its own where a few colors are enough.
 *
 * `swatches` is a space-separated list of colors, shown as a listbox whose
 * selected option is the swatch that's `value`. Selection follows focus, and
 * each swatch is named by its hex code.
 *
 * `value` is a lowercase hex color, "#rrggbb", or "#rrggbbaa" when it isn't
 * opaque, so it can be handed to the other parts. It takes "#rgb" and "#rgba"
 * too, and anything else is taken as "#000000", as a native color input takes
 * it. A color that isn't a swatch selects none. Like a native input's `value`,
 * the attribute is the default and the property is the current value.
 *
 * Each swatch sets `--color-swatch-picker-swatch` to its color, which
 * colors it, since a swatch without its color isn't one. Style the rest
 * through its parts and through `:state(disabled)` and `:state(error)`.
 *
 * Every color is a valid value, so it's never invalid on its own. For a rule
 * of your own, call `setCustomValidity()` or `setValidity()`. The validity
 * message shows in its description, as on Slider, once validity is reported.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {string} [swatches=''] - Space-separated colors to pick from. Ones that aren't colors are left out.
 * @attr {string} [value='#000000'] - Like a native input's `value`, the attribute is the default and the property is the current value. "#000000" when unset.
 *
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart description - Text about the swatches, and its validity message when it has one
 * @csspart label - The label
 * @csspart selected - The swatch that's value
 * @csspart swatch - A swatch
 * @csspart swatches - The swatches
 * @csspart validity-message - The validity message, which says why the value is invalid
 *
 * @cssstate disabled - While it's disabled.
 * @cssstate error - While it's invalid and its validity message shows, which is once its validity is reported, as when its form is submitted.
 *
 * @fires {Event} change - When the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
 * @fires {Event} input - As the user changes its value, as a native control's does. Setting it from code doesn't dispatch it.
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
 * @prop {string} validationMessage - What's wrong, as the validity message says it: the message given to `setCustomValidity()` or `setValidity()`. Empty while it's valid.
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
export default class ColorSwatchPicker extends LitElement {
  static formAssociated = true;

  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  @property({ reflect: true })
  @required
  label?: string;

  @property({ reflect: true, type: Boolean })
  disabled = false;

  @property({ attribute: 'hide-label', reflect: true, type: Boolean })
  hideLabel = false;

  @property({ reflect: true, useDefault: true })
  name = '';

  /**
   * Space-separated colors to pick from. Ones that aren't colors are left out.
   */
  @property({ reflect: true, useDefault: true })
  swatches = '';

  /**
   * Like a native input's `value`, the attribute is the default and the
   * property is the current value. "#000000" when unset.
   *
   * @default '#000000'
   */
  @property({
    // A removed attribute is `null`, which is taken as "#000000" like any other
    // value that isn't a color.
    converter: { fromAttribute: (value: string | null) => value ?? '' },
  })
  get value(): string {
    return this.#value;
  }

  set value(value: string) {
    const old = this.#value;
    this.#value = normalize(value) ?? '#000000';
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
   * `setCustomValidity()` or `setValidity()`. Empty while it's valid.
   */
  get validationMessage(): string {
    return this.#customValidity.validationMessage;
  }

  get validity(): ValidityState {
    return this.#internals.validity;
  }

  get willValidate(): boolean {
    return this.#internals.willValidate;
  }

  checkValidity(): boolean {
    return this.#customValidity.checkValidity();
  }

  override focus(options?: FocusOptions) {
    this.#rovingTabindex.tabbableItem?.focus(options);
  }

  formDisabledCallback(isDisabled: boolean): void {
    afterReflection(() => {
      this.isFormDisabled = isDisabled;
    });
  }

  formResetCallback(): void {
    this.value = this.getAttribute('value') ?? '';
    this.resetValidityFeedback();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    // It's only ever given what `#updateFormValue()` set, which is a string or
    // nothing.
    this.value = typeof state === 'string' ? state : '';
  }

  override render() {
    // ARIA goes on attributes rather than on ElementInternals. Screenreaders
    // read both. But Playwright's role queries and ARIA snapshots, and Axe,
    // only read attributes, which would leave the ARIA untested.
    return html`<div id="label" part="label">
        <!-- The label -->
        ${this.label}
      </div>

      <div
        aria-describedby="description"
        aria-invalid=${this.#customValidity.isShowingFeedback ? 'true' : 'false'}
        aria-labelledby="label"
        data-test="swatches"
        part="swatches"
        role="listbox"
        @click=${this.#onClick}
        @focusout=${this.#onFocusOut}
        @keydown=${this.#onKeydown}
        ${ref(this.#swatchesElementRef)}
      >
        <!-- The swatches -->
        ${this.#swatches.map((swatch) => {
          const isSelected = swatch === this.value;

          return html`<div
            aria-disabled=${ifDefined(this.#isDisabled ? 'true' : undefined)}
            aria-label=${swatch}
            aria-selected=${isSelected}
            data-value=${swatch}
            part=${isSelected ? 'swatch selected' : 'swatch'}
            role="option"
            style=${styleMap({ '--color-swatch-picker-swatch': swatch })}
          >
            <!--
              A swatch
              @part swatch - A swatch
              @part selected - The swatch that's value
            -->
          </div>`;
        })}
      </div>

      <div id="description" part="description">
        <!-- Text about the swatches, and its validity message when it has one -->
        <slot name="description">
          <!-- @type {Element | string} -->
        </slot>

        ${when(
          this.#customValidity.isShowingFeedback && this.validationMessage,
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
    return this.#customValidity.reportValidity();
  }

  // So its form data is current as soon as a property is set, as a native
  // control's is, rather than an update later.
  override requestUpdate(
    ...parameters: Parameters<LitElement['requestUpdate']>
  ) {
    super.requestUpdate(...parameters);

    // Its private fields aren't set until it's constructed, nor its
    // template rendered until its first update.
    if (this.hasUpdated) {
      this.#updateFormValue();
    }
  }

  /**
   * Clears the validity feedback without changing `validity`.
   */
  resetValidityFeedback(): void {
    this.#customValidity.resetFeedback();
  }

  setCustomValidity(message: string): void {
    this.#customValidity.setCustomValidity(message);
  }

  setValidity(flags?: ValidityStateFlags, message?: string): void {
    this.#customValidity.setValidity(flags, message);
  }

  // Untyped because `isFormDisabled` is private, and `PropertyValues<this>`
  // only knows public keys.
  override updated(changes: PropertyValues) {
    if (changes.has('disabled') || changes.has('isFormDisabled')) {
      this.#setState('disabled', this.#isDisabled);
    }

    this.#setState('error', this.#customValidity.isShowingFeedback);

    this.#rovingTabindex.makeTabbable(
      this.#swatchElements.find(
        (element) => element.getAttribute('aria-selected') === 'true',
      ),
    );

    this.#updateFormValue();
  }

  override willUpdate(changes: PropertyValues) {
    // `custom-validity` is `setCustomValidity()` from markup. Its message shows
    // at once, rather than once validity is reported, since it's an error the
    // page already knows about, such as one from a server.
    if (changes.has('customValidity')) {
      this.#customValidity.setCustomValidity(this.customValidity ?? '');

      if (this.customValidity) {
        this.#customValidity.showFeedback();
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
  }

  @state()
  private isFormDisabled = false;

  // A consumer's `aria-*`, and Tooltip's, Popover's and Menu's, on the host.
  // It does its work through the host's lifecycle, so nothing calls it.
  // eslint-disable-next-line no-unused-private-class-members
  #ariaForwarding = new AriaForwarding(this, {
    target: () => this.#swatchesElementRef.value,
  });

  #customValidity = new CustomValidity(this, {
    anchor: () => this.#rovingTabindex.tabbableItem,
    internals: () => this.#internals,
    isDisabled: () => this.#isDisabled,
  });

  #internals: ElementInternals;

  #rovingTabindex = new RovingTabindex<HTMLElement>({
    hasHomeAndEnd: true,
    isNavigable: () => !this.#isDisabled,
    items: () => this.#swatchElements,
    orientation: () => 'both',
  });

  #swatchesElementRef = createRef<HTMLDivElement>();

  #value = '#000000';

  get #isDisabled() {
    return this.disabled || this.isFormDisabled;
  }

  get #swatchElements() {
    return [...this.renderRoot.querySelectorAll<HTMLElement>('[role=option]')];
  }

  // Each as `value` would be, without the ones that aren't colors.
  get #swatches() {
    // Nothing is no swatches, as when a framework sets `undefined` or the
    // attribute's removed.
    const swatches = (this.swatches as string | null | undefined) ?? '';

    return swatches.split(/\s+/).flatMap((swatch) => {
      const hex = normalize(swatch);
      return hex ? [hex] : [];
    });
  }

  #onClick = (event: MouseEvent) => {
    const swatch = (event.target as HTMLElement).closest<HTMLElement>(
      '[role=option]',
    );

    if (swatch && !this.#isDisabled) {
      this.#select(swatch);
    }
  };

  // Only when focus leaves the swatches.
  #onFocusOut = (event: FocusEvent) => {
    const isInside =
      event.relatedTarget instanceof Node &&
      this.renderRoot.contains(event.relatedTarget);

    if (!isInside) {
      this.#customValidity.reportOnBlur();
    }
  };

  #onKeydown = (event: KeyboardEvent) => {
    // Those are the browser's own shortcuts, such as Alt and Left for Back.
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const swatch = this.#rovingTabindex.next(
      event,
      event.target as HTMLElement,
    );

    if (swatch) {
      event.preventDefault(); // Prevent page scroll
      swatch.focus();
      this.#select(swatch);
    }
  };

  #select(swatch: HTMLElement) {
    const value = String(swatch.dataset.value);

    if (value === this.#value) {
      return;
    }

    this.value = value;
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  #setState(state: string, isActive: boolean) {
    if (isActive) {
      this.#internals.states.add(state);
    } else {
      this.#internals.states.delete(state);
    }
  }

  #updateFormValue() {
    this.#internals.setFormValue(
      this.#isDisabled || this.name === '' ? null : this.value,
    );
  }
}

// "#rrggbb", or "#rrggbbaa" when it isn't opaque, or undefined when it isn't a
// color.
function normalize(value: string) {
  const color = parse(value);
  return color ? toHex(color, true) : undefined;
}
