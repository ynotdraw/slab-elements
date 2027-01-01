import {
  html,
  type CSSResultGroup,
  type CSSResultOrNative,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { styleMap } from 'lit/directives/style-map.js';
import { when } from 'lit/directives/when.js';
import popupPosition, {
  type PopupAlign,
  type PopupPlacement,
} from './library/popup-position.js';
import Calendar from './calendar.class.js';
import DateTimeField from './date-time-field.class.js';
import afterReflection from './library/after-reflection.js';
import StringsController, {
  calendarStrings,
  langOf,
  dateTimePickerStrings,
} from './library/strings.js';
import styles from './date-time-picker.styles.js';
import assertCanShowPicker from './library/assert-can-show-picker.js';
import scopedRegistry from './library/scoped-registry.js';

// Its Calendar is in a registry of its own where the browser supports that,
// so it works when `slab-calendar` isn't registered, as with a class-only
// import, or is another version's.
const calendarRegistry = scopedRegistry({ 'slab-calendar': Calendar });

// "yyyy-mm-dd" from "yyyy-mm-ddThh:mm", or an empty string from one.
function dateOf(dateTime: string) {
  return dateTime.split('T', 1).join('');
}

// "hh:mm", with ":ss" and ".sss" when it has them, from "yyyy-mm-ddThh:mm",
// or an empty string from an empty one.
function timeOf(dateTime: string) {
  return dateTime.split('T', 2)[1] ?? '';
}

/**
 * A date and time picker with no visual styles: a Date Time Field, with a
 * button beside its input that opens a Calendar and a time input in a popover,
 * as Date Picker does for a date.
 *
 * It's Date Time Field, so everything a Date Time Field does it does too: the
 * native `<input type="datetime-local">` to type into, its value, its time
 * zone select, `min`, `max`, `step`, `required`, validity, and taking part in
 * a form. Only the picker is different. The browser's own is hidden where it
 * can be, and a Calendar and a native `<input type="time">` are used instead,
 * so the picker is the same in every browser and can be styled. Firefox keeps
 * an icon of its own in the input, which can't be hidden.
 *
 * The button opens and closes a non-modal `role="dialog"`, named by the
 * field's label, with a Calendar and a time input in it. The button says
 * "Choose date and time" unless `button-label` is set, and is `aria-expanded`
 * while the picker is open. Alt+ArrowDown in the input opens it too. Opening
 * it focuses the selected day, or else today, kept between the days of `min`
 * and `max`.
 *
 * Picking a day sets the value's date and keeps its time, or takes the time
 * input's, or midnight when that's empty too. Changing the time sets the
 * value's time once there's a day, as a native datetime-local input has no
 * value until it has both. Each dispatches "input" and "change" as typing
 * does. The picker stays open, so a day and then a time can be picked, and
 * Escape and a click outside close it, the way a native popover closes.
 * Focus goes back to the button when it closes from inside.
 *
 * `calendar`, `week-start`, `months` and `isDateUnavailable` are passed to the
 * Calendar, and so are the days of `min` and `max`, so days outside them can't be
 * picked. A time outside them on the first or last day can, and is a
 * `rangeUnderflow` or `rangeOverflow`, as on the input. `step` is passed to
 * the time input. The Calendar's language is the field's nearest `lang`.
 *
 * `open` reflects whether the picker is open, and setting it opens or closes
 * the picker, as `showPicker()` and `hidePicker()` do.
 *
 * The calendar opens below the field, lined up with its start edge, and flips
 * above it when there isn't room. `placement`, `align` and `offset` change
 * the side, the alignment and the distance.
 *
 * Style the field through Date Time Field's parts and states, the button
 * through `::part(button)` and `:host([open])`, the popover through
 * `::part(popover)`, the time input through `::part(time)`, and the Calendar
 * through its own parts, which are exported with the same names.
 *
 * @attr {string} label - Names it. It's the accessible name, and the visible label where there is one.
 * @attr {PopupAlign} [align='start'] - How the calendar lines up with the field: by their start edges, their centers, or their end edges. "start" is the left in a left-to-right page and the right in a right-to-left one.
 * @attr {HTMLInputElement['autocomplete']} [autocomplete] - What the browser may fill it with, as a native input's `autocomplete` says.
 * @attr {string} [button-label] - The button's text and so its accessible name, which it stays when an icon is slotted into `button-icon`. "Choose date and time" in English when unset.
 * @attr {string} [calendar] - The calendar system the Calendar's months and years are in, such as "hebrew" or "persian", as `Intl` names them. Its language's own when unset, as on Calendar. The value is a Gregorian date whatever it is.
 * @attr {string} [custom-validity] - Makes it invalid with this message, as `setCustomValidity()` does, and shows the message at once rather than once validity is reported, for an error the page already knows about, such as one from a server. Removing it, or setting it to an empty string, makes it valid again, unless something else makes it invalid.
 * @attr {boolean} [disabled=false] - Disables it, as `disabled` does a native control: the user can't focus or use it, and a form control's value isn't submitted.
 * @attr {boolean} [hide-label=false] - Hides the label visually and leaves it as the accessible name, for a design that shows the label some other way.
 * @attr {string} [max] - The latest date and time allowed, as "yyyy-mm-ddThh:mm".
 * @attr {string} [min] - The earliest date and time allowed, as "yyyy-mm-ddThh:mm". Also where `step` counts from.
 * @attr {number} [months=1] - How many months the Calendar shows side by side.
 * @attr {string} [name=''] - The name its value is submitted under, as a native control's `name`.
 * @attr {number} [offset=0] - How many pixels farther from the field the calendar sits, on top of any margin on `::part(popover)`.
 * @attr {boolean} [open=false] - Whether the picker is open, however it got there or went away. Setting it opens or closes the picker.
 * @attr {Extract<PopupPlacement, 'bottom'|'top'>} [placement='bottom'] - The side of the field the calendar opens on, when there's room. It flips when there isn't.
 * @attr {boolean} [readonly=false] - Lets the user select the value but not change it, as `readonly` does a native input. The value is still submitted.
 * @attr {boolean} [required=false] - Makes it invalid while it has no value, as `required` does a native control.
 * @attr {string} [step] - In seconds, or "any". 60 when unset, so there's no seconds to fill in. Counted from `min` when there is one.
 * @attr {string} [time-label] - The time input's label, and so its accessible name. "Time" in English when unset.
 * @attr {string} [time-zone] - An IANA time zone name, such as "America/New_York". The browser's own when unset, and when it's a time zone the browser doesn't know. Like `value`, the attribute is the default and the property is the current one, so the attribute doesn't change as the person picks another.
 * @attr {string} [time-zone-label] - The select's label, and so its accessible name along with `label`. "Time zone" in English when unset.
 * @attr {string} [time-zone-name] - The name the time zone is submitted under. It isn't submitted when unset, as a native select without a `name` isn't.
 * @attr {string} [time-zones] - The time zones to choose from, as space-separated IANA names, in the order they're listed. Every time zone the browser knows when unset. The current one is always listed, even when it isn't one of these.
 * @attr {string} [value=''] - A "yyyy-mm-ddThh:mm" string, with ":ss" and ".sss" when it has them. Like a native input, the attribute is the default value and the property is the current one, so the attribute doesn't change as the field is edited.
 * @attr {number} [week-start] - The day the Calendar's weeks start on, from 0 for Sunday to 6 for Saturday. Its language's own when unset, as on Calendar.
 *
 * @slot {Element} [button-icon] - An icon to show in the button in place of its text, such as a calendar icon. The button is still named by its button-label.
 * @slot {Element | string} [description] - Text that describes it, such as a hint or what the validity message means. It's its accessible description.
 * @slot {Element} [next-icon] - An icon to show in the Calendar's next month button in place of its text, such as an SVG. The button keeps its name.
 * @slot {Element} [previous-icon] - An icon to show in the Calendar's previous month button in place of its text, such as an SVG. The button keeps its name.
 * @slot {Element | string} [validity-message] - Shown in place of the validity message's text while it's invalid and the message shows, for wording of your own, a translation, or a link. It's part of its accessible description, and `validationMessage` stays the browser's or `setCustomValidity()`'s.
 *
 * @csspart button - Opens and closes the picker
 * @csspart calendar - The Calendar in the popover
 * @csspart control - The input and the button
 * @csspart description - Text about the field, and its validity message when it has one
 * @csspart fields - The input, and the select with its label
 * @csspart input - The input
 * @csspart label - The label
 * @csspart popover - The popover the Calendar and the time input are in
 * @csspart time - The time input
 * @csspart time-field - The time input and its label
 * @csspart time-label - The time input's label
 * @csspart time-zone - The time zone select
 * @csspart time-zone-field - The select and its label
 * @csspart time-zone-label - The select's label
 * @csspart validity-message - The validity message, which says why the value is invalid
 *
 * @cssstate disabled - While it's disabled.
 * @cssstate error - While it's invalid and its validity message shows, which is once its validity is reported, as when its form is submitted.
 * @cssstate open - While it's open.
 * @cssstate readonly - While it's read-only.
 * @cssstate required - While it's required, for styles such as an asterisk.
 *
 * @fires {ToggleEvent} beforetoggle - Before it opens or closes, as a `ToggleEvent` that doesn't bubble. Cancel it while it's opening to keep it closed.
 * @fires {Event} change - When the user changes its value or its time zone, as a native control's does. Setting either from code doesn't dispatch it.
 * @fires {Event} input - As the user changes its value or its time zone, as a native control's does. Setting either from code doesn't dispatch it.
 * @fires {Event} invalid - When a check finds its value invalid, as a native control's does. Cancel it to leave the validity message unshown, after a blur, a submit or `reportValidity()`, and focus where it is.
 * @fires {ToggleEvent} toggle - When it opens or closes, as a `ToggleEvent` with `oldState` and `newState` that doesn't bubble, as a popover's does.
 *
 * @prop {string} defaultValue - The value it starts with, and goes back to when its form resets. It's the `value` attribute, as a native input's `defaultValue` is, so setting it sets the attribute, and `value` with it.
 *
 * @readonly
 * @prop {HTMLFormElement | null} form - The form it belongs to, or `null`.
 *
 * @prop {(date: string) => boolean | undefined} isDateUnavailable - Whether a day can't be picked in the Calendar, from that day as "yyyy-mm-dd", for days such as weekends or ones already booked. It's passed to the Calendar. A day typed into the input isn't checked against it, as validity is the native input's.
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
 * @prop {Date | null} valueAsDate - The moment `value` is in `timeZone`, as a `Date`, or `null` when empty. A native datetime-local input's is always `null`, since it has no time zone. A time that happens twice, when clocks go back, is the earlier one, and a time that never happens, when they go forward, is moved forward by the gap. Setting it sets `value` to the `Date`'s wall-clock time in `timeZone`.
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
 * @method hidePicker - Closes the picker.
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
 * @method showPicker - Opens the picker and focuses the Calendar's tabbable day. As a native input's, it throws without a user gesture, or while it's disabled or read-only.
 */
export default class DateTimePicker extends DateTimeField {
  static override shadowRootOptions: ShadowRootInit = {
    ...DateTimeField.shadowRootOptions,
    ...calendarRegistry.shadowRootOptions,
  };

  /**
   * The calendar system the Calendar's months and years are in, such as
   * "hebrew" or "persian", as `Intl` names them. Its language's own when
   * unset, as on Calendar. The value is a Gregorian date whatever it is.
   */
  @property({ reflect: true })
  calendar?: string;

  /**
   * The button's text and so its accessible name, which it stays when an icon
   * is slotted into `button-icon`. "Choose date and time" in English when unset.
   */
  @property({ attribute: 'button-label', reflect: true })
  buttonLabel?: string;

  /**
   * Whether a day can't be picked in the Calendar, from that day as
   * "yyyy-mm-dd", for days such as weekends or ones already booked. It's
   * passed to the Calendar. A day typed into the input isn't checked against
   * it, as validity is the native input's.
   */
  @property({ attribute: false })
  isDateUnavailable?: (date: string) => boolean;

  /**
   * How many months the Calendar shows side by side.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  months = 1;

  /**
   * Whether the picker is open, however it got there or went away. Setting it
   * opens or closes the picker.
   */
  @property({ reflect: true, type: Boolean })
  open = false;

  /**
   * The side of the field the calendar opens on, when there's room. It flips
   * when there isn't.
   */
  @property({ reflect: true, useDefault: true })
  placement: Extract<PopupPlacement, 'bottom' | 'top'> = 'bottom';

  /**
   * How the calendar lines up with the field: by their start edges, their
   * centers, or their end edges. "start" is the left in a left-to-right page
   * and the right in a right-to-left one.
   */
  @property({ reflect: true, useDefault: true })
  align: PopupAlign = 'start';

  /**
   * How many pixels farther from the field the calendar sits, on top of any
   * margin on `::part(popover)`.
   */
  @property({ reflect: true, type: Number, useDefault: true })
  offset = 0;

  /**
   * The time input's label, and so its accessible name. "Time" in English
   * when unset.
   */
  @property({ attribute: 'time-label', reflect: true })
  timeLabel?: string;

  /**
   * The day the Calendar's weeks start on, from 0 for Sunday to 6 for
   * Saturday. Its language's own when unset, as on Calendar.
   */
  @property({ attribute: 'week-start', reflect: true, type: Number })
  weekStart?: number;

  override connectedCallback() {
    super.connectedCallback();

    // A `value` or `step` set while it was out of the page isn't in its time
    // input yet.
    this.requestUpdate();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();

    // A popover that's removed while it's opening or closing never gets to
    // "toggle".
    this.#nextState = undefined;

    // The browser closes its popover as it leaves the page, and doesn't say so.
    if (this.hasUpdated) {
      this.open = false;
    }
  }

  override formDisabledCallback(isDisabled: boolean): void {
    super.formDisabledCallback(isDisabled);

    afterReflection(() => {
      this.isDisabledByForm = isDisabled;
    });
  }

  /**
   * Closes the picker.
   */
  hidePicker(): void {
    const popover = this.#popoverElementRef.value;

    // Hiding a popover that's already closing stops its "toggle" from being
    // dispatched.
    if (popover?.matches(':popover-open') && this.#nextState !== 'closed') {
      popover.hidePopover();
    }
  }

  /** @internal For Slab's own subclasses. Not public API. */
  protected override renderControl(input: TemplateResult): TemplateResult {
    // On the button as well as in it, so it's still the button's name when
    // an icon is slotted in place of the text.
    const buttonLabel =
      this.buttonLabel ?? this.#strings.value.dateTimePickerButton;

    const calendar = this.#calendarStrings.value;

    return html`<div part="control" @keydown=${this.#onControlKeydown}>
        <!-- The input and the button -->
        ${input}

        <button
          aria-controls="popover"
          aria-expanded=${this.open ? 'true' : 'false'}
          aria-haspopup="dialog"
          aria-label=${buttonLabel}
          data-test="button"
          part="button"
          type="button"
          ?disabled=${this.#isButtonDisabled}
          ${ref(this.#buttonElementRef)}
        >
          <!-- Opens and closes the picker -->
          <slot name="button-icon">
            <!--
              An icon to show in the button in place of its text, such as a calendar icon. The button is still named by its button-label.
              @type {Element}
            -->
            ${buttonLabel}
          </slot>
        </button>
      </div>

      <div
        aria-label=${ifDefined(this.label)}
        data-test="popover"
        id="popover"
        part="popover"
        style=${styleMap(popupPosition(this))}
        .popover=${'auto'}
        role="dialog"
        @beforetoggle=${this.#onPopoverBeforeToggle}
        @toggle=${this.#onPopoverToggle}
        ${ref(this.#popoverElementRef)}
      >
        <!-- The popover the Calendar and the time input are in -->
        ${when(
          this.isCalendarRendered,
          () =>
            html`<slab-calendar
              calendar=${ifDefined(this.calendar)}
              data-test="calendar"
              exportparts="day, disabled, empty, grid, header, heading, month, month-heading, months, next, previous, selected, today, unavailable, weekday"
              lang=${ifDefined(langOf(this) || undefined)}
              max=${ifDefined(this.max && dateOf(this.max))}
              min=${ifDefined(this.min && dateOf(this.min))}
              months=${this.months}
              part="calendar"
              week-start=${ifDefined(this.weekStart)}
              .isDateUnavailable=${this.isDateUnavailable}
              .value=${dateOf(this.value)}
              @change=${this.#onCalendarChange}
              ${ref(this.#calendarElementRef)}
            >
              <slot name="previous-icon" slot="previous-icon">
                <!--
                  An icon to show in the Calendar's previous month button in place of its text, such as an SVG. The button keeps its name.
                  @type {Element}
                -->
                ${calendar.calendarPreviousMonth}
              </slot>
              <slot name="next-icon" slot="next-icon">
                <!--
                  An icon to show in the Calendar's next month button in place of its text, such as an SVG. The button keeps its name.
                  @type {Element}
                -->
                ${calendar.calendarNextMonth}
              </slot>
            </slab-calendar>`,
        )}

        <div part="time-field">
          <!-- The time input and its label -->
          <label for="time" part="time-label">
            <!-- The time input's label -->
            ${this.timeLabel ?? this.#strings.value.dateTimePickerTime}
          </label>

          <input
            data-test="time"
            id="time"
            part="time"
            type="time"
            @change=${this.#onTimeChangeOrInput}
            @input=${this.#onTimeChangeOrInput}
            ${ref(this.#timeElementRef)}
          />
        </div>
      </div>`;
  }

  /**
   * Opens the picker and focuses the Calendar's tabbable day. As a native
   * input's, it throws without a user gesture, or while it's disabled or
   * read-only.
   */
  override showPicker(): void {
    assertCanShowPicker({ isMutable: !this.#isButtonDisabled });
    this.#showPicker();
  }

  override updated(changes: PropertyValues) {
    super.updated(changes);

    const button = this.#buttonElementRef.value;
    const popover = this.#popoverElementRef.value;
    const time = this.#timeElementRef.value;

    // Set here rather than in the template because lit-analyzer doesn't know
    // `popovertarget` reaches an element by reference. With it, the platform
    // treats the button as part of the popover: a click on it toggles the
    // popover rather than light dismiss closing it first, and focus goes back
    // to it when the popover closes.
    /* v8 ignore next 3 */
    if (button && popover) {
      button.popoverTargetElement = popover;
    }

    if (changes.has('value')) {
      this.#isTimeStale = true;
    }

    // There's no time input to reach while the picker is out of the page.
    // It updates once it's put back.
    if (time) {
      // Also set here rather than in the template: lit-analyzer types `step`
      // as a number, and the platform also takes "any".
      if (this.step === undefined) {
        time.removeAttribute('step');
      } else {
        time.setAttribute('step', this.step);
      }

      // Only when the value changes, so a time picked before a day, which
      // leaves the value empty, stays in the time input until a day is picked.
      if (this.#isTimeStale && time.value !== timeOf(this.value)) {
        time.value = timeOf(this.value);
      }

      this.#isTimeStale = false;
    }

    // A picker left open can't be picked from once the field can't change.
    if (this.#isButtonDisabled) {
      this.hidePicker();
    }

    // The popover can't be opened before it's rendered, so an `open` set
    // before then is acted on here.
    //
    // A "beforetoggle" listener can set `open` too, and an update can come
    // before the popover has opened or closed. Showing it again then throws,
    // and hiding it again stops its "toggle" from being dispatched. So it's
    // left alone, and "toggle" sets `open` to match the popover.
    const isPopoverOpen = popover?.matches(':popover-open') === true;

    if (
      changes.has('open') &&
      (this.#nextState === undefined ||
        isPopoverOpen === (this.#nextState === 'open'))
    ) {
      if (this.open) {
        this.#showPicker();
      } else {
        this.hidePicker();
      }

      // A disabled or readonly one stays closed, so `open` goes back to the
      // popover's word for it.
      this.open = popover?.matches(':popover-open') === true;
    }

    if (this.open) {
      this.internals.states.add('open');
    } else {
      this.internals.states.delete('open');
    }
  }

  // An `open` set before its popover can be opened, so the Calendar is there by
  // the time it is.
  override willUpdate(changes: PropertyValues) {
    super.willUpdate(changes);

    if (this.open) {
      this.isCalendarRendered = true;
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

    if (calendarRegistry.creationScope) {
      this.renderOptions.creationScope = calendarRegistry.creationScope;
    }
  }

  // Not until it's first opened, since a Calendar takes many times longer to
  // render than the rest of the picker, and most are never opened. It stays
  // rendered from then on.
  @state()
  private isCalendarRendered = false;

  // Date Time Field's own is private, and the button is disabled along with
  // the input.
  @state()
  private isDisabledByForm = false;

  #buttonElementRef = createRef<HTMLButtonElement>();

  #calendarElementRef = createRef<Calendar>();

  // The Calendar's own, for the text its month buttons show when they're
  // given no icon, since what's slotted from here replaces its fallback.
  #calendarStrings = new StringsController(this, calendarStrings);

  // Whether the value has changed since the time input was last set from it.
  #isTimeStale = false;

  // What its popover is changing to, from "beforetoggle" until "toggle". The
  // platform opens and closes it on clicks and Escape, and an update can come
  // before it has.
  #nextState?: 'closed' | 'open';

  #popoverElementRef = createRef<HTMLDivElement>();

  #strings = new StringsController(this, dateTimePickerStrings);

  #timeElementRef = createRef<HTMLInputElement>();

  get #isButtonDisabled() {
    return this.disabled || this.isDisabledByForm || this.readonly;
  }

  #onCalendarChange = (event: Event) => {
    // The Calendar's "change" composes, and would otherwise leave the host
    // alongside the one dispatched below.
    event.stopPropagation();

    // The Calendar is the only thing in here that dispatches one.
    /* v8 ignore next 3 */
    if (!(event.target instanceof Calendar)) {
      return;
    }

    // The value's time, or else the one picked before a day was, or else
    // midnight. The time input always shows the value's when it has one.
    /* v8 ignore next */
    const time = this.#timeElementRef.value?.value ?? '';

    this.value = `${event.target.value}T${time === '' ? '00:00' : time}`;

    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  };

  // Alt+ArrowDown is what opens the picker of a native datetime-local input
  // and of a combobox, so it opens this one, and not the browser's.
  #onControlKeydown = (event: KeyboardEvent) => {
    if (event.altKey && event.key === 'ArrowDown') {
      event.preventDefault();
      this.#showPicker();
    }
  };

  // The platform gives focus back to the button when the popover closes with
  // focus inside it. But "inside" means inside the popover's own tree, and the
  // focused day is in the Calendar's shadow root, so it never counts. This
  // does what the platform would, before the popover closes and takes focus
  // with it.
  #onPopoverBeforeToggle = (event: ToggleEvent) => {
    // Chromium lets the popover's own "beforetoggle" out of the shadow root,
    // where Firefox and WebKit don't. Stopped so there's only ever the host's,
    // where a consumer can cancel an opening, as on a native popover.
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

      // A listener may have set it too.
      this.open = false;

      return;
    }

    // Set after the listeners have run, since one can move the picker, and
    // it's still opening then, or remove it, and it isn't.
    if (this.isConnected) {
      this.#nextState = event.newState === 'open' ? 'open' : 'closed';
    }

    // Now rather than in the next update, so it's in the popover as that
    // opens.
    if (event.newState === 'open') {
      this.isCalendarRendered = true;
      this.performUpdate();
    }

    const popover = this.#popoverElementRef.value;
    const focused = this.shadowRoot?.activeElement;

    if (event.newState === 'closed' && focused && popover?.contains(focused)) {
      this.#buttonElementRef.value?.focus();
    }
  };

  #onPopoverToggle = async (event: ToggleEvent) => {
    // A popover's "toggle" doesn't leave the shadow root in every browser, so
    // it's dispatched again from the host.
    event.stopPropagation();

    // `aria-expanded` follows it. The platform would compute that from
    // `popovertarget`, but Playwright's role queries and ARIA snapshots, and
    // Axe, only read attributes.
    this.open = event.newState === 'open';
    this.#nextState = undefined;

    this.dispatchEvent(
      new ToggleEvent('toggle', {
        newState: event.newState,
        oldState: event.oldState,
      }),
    );

    // A listener can disable it or make it readonly while it's opening, too
    // early for the popover to be closed.
    if (this.#isButtonDisabled) {
      this.hidePicker();
    }

    if (this.open) {
      // The Calendar may render its tabbable day anew for the current value.
      await this.#calendarElementRef.value?.updateComplete;
      this.#calendarElementRef.value?.focus();
    }
  };

  // A native datetime-local input has no value until it has a date and a
  // time, so a time picked before a day waits in the time input for one. An
  // emptied time leaves the value's as it was, and the time input shows it
  // again once it's left.
  #onTimeChangeOrInput = (event: Event) => {
    // "input" composes, and would otherwise leave the host alongside the one
    // dispatched below.
    event.stopPropagation();

    const time = this.#timeElementRef.value;
    const date = dateOf(this.value);

    /* v8 ignore next 3 */
    if (!time) {
      return;
    }

    if (date === '' || time.value === '') {
      if (event.type === 'change' && date !== '') {
        time.value = timeOf(this.value);
      }

      return;
    }

    this.value = `${date}T${time.value}`;

    // Dispatched by name, as Date Time Field's are, so the analyzer finds
    // them.
    if (event.type === 'input') {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    } else {
      this.dispatchEvent(
        new Event('change', { bubbles: true, composed: true }),
      );
    }
  };

  // Without `showPicker()`'s checks, for `open` and the keyboard. Alt+ArrowDown
  // is a user gesture, but `open` needn't be set from one.
  #showPicker(): void {
    const popover = this.#popoverElementRef.value;

    if (
      popover &&
      !this.#isButtonDisabled &&
      !popover.matches(':popover-open')
    ) {
      popover.showPopover({ source: this.#buttonElementRef.value });
    }
  }
}
