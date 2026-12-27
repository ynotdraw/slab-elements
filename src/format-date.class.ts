import { html } from 'lit';
import { property } from 'lit/decorators.js';
import LitElement from './library/lit-element.js';
import {
  formatOptionsConverter,
  isValidDate,
  localeOf,
  toDate,
} from './library/format.js';
import slab from './library/version.js';

/**
 * A date, a time or both, formatted for the user's language with
 * `Intl.DateTimeFormat`, in a native `<time>` whose `datetime` is the date
 * the text says, so it stays machine-readable.
 *
 * Set `datetime` to any date `new Date()` reads, such as "2026-12-07" or
 * "2026-12-07T14:30:00Z", or the property to a `Date`. A date with no time is
 * that day where the user is, as a `<time>`'s is, rather than midnight UTC.
 * Unset, it's now.
 *
 * It's formatted in the language of the nearest `lang`, or the browser's when
 * there's none, with `format-options`, such as `{ "dateStyle": "long" }` or
 * `{ "timeStyle": "short", "timeZone": "Asia/Tokyo" }`. Unset, `Intl` formats
 * the date alone, numerically. A date that doesn't parse renders nothing.
 *
 * Style it through its part.
 *
 * @attr {Date|string} [datetime] - The date, as `new Date()` reads it, such as "2026-12-07" or "2026-12-07T14:30:00Z". The property also takes a `Date`. A date with no time is that day where the user is. Now when unset.
 * @attr {Intl.DateTimeFormatOptions} [format-options] - Formats the date with `Intl.DateTimeFormat`, in the language of the nearest `lang`, using these options, such as `{ dateStyle: 'long' }`. The attribute is the options as JSON. `Intl`'s defaults, the date alone and numeric, when unset.
 *
 * @csspart time - The time, its text the formatted date
 */
export default class FormatDate extends LitElement {
  /**
   * The date, as `new Date()` reads it, such as "2026-12-07" or
   * "2026-12-07T14:30:00Z". The property also takes a `Date`. A date with no
   * time is that day where the user is. Now when unset.
   */
  @property({ attribute: 'datetime' })
  dateTime?: Date | string;

  /**
   * Formats the date with `Intl.DateTimeFormat`, in the language of the
   * nearest `lang`, using these options, such as `{ dateStyle: 'long' }`. The
   * attribute is the options as JSON. `Intl`'s defaults, the date alone and
   * numeric, when unset.
   */
  @property({ attribute: 'format-options', converter: formatOptionsConverter })
  formatOptions?: Intl.DateTimeFormatOptions;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override render() {
    const date = toDate(this.dateTime);

    if (!isValidDate(date)) {
      return html`<time part="time"
        ><!-- The time, its text the formatted date --></time
      >`;
    }

    return html`<time datetime=${date.toISOString()} part="time"
      ><!-- The time, its text the formatted date -->${new Intl.DateTimeFormat(
        localeOf(this),
        this.formatOptions,
      ).format(date)}</time
    >`;
  }
}
