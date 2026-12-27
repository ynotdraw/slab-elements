import { html } from 'lit';
import { property } from 'lit/decorators.js';
import LitElement from './library/lit-element.js';
import {
  formatOptionsConverter,
  isValidDate,
  localeOf,
  toDate,
} from './library/format.js';
import required from './library/required.js';
import slab from './library/version.js';

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;
const week = 7 * day;

// From this many hours on, rounded, days are counted instead.
const hoursInDay = 24;

// Each unit, how long one is, and the count, rounded, from which the next
// unit takes over, so it's "59 minutes ago" and then "1 hour ago". A month
// and a year are their average lengths in the Gregorian calendar.
const units = [
  ['second', second, 60],
  ['minute', minute, 60],
  ['hour', hour, hoursInDay],
  ['day', day, 7],
  ['week', week, 5],
  ['month', 30.436875 * day, 12],
  ['year', 365.2425 * day, Infinity],
] as const;

/**
 * How long ago or from now a date is, such as "3 minutes ago", "yesterday"
 * or "in 2 weeks", formatted for the user's language with
 * `Intl.RelativeTimeFormat`, in a native `<time>` whose `datetime` is the
 * date itself, so it stays machine-readable.
 *
 * Set `datetime` to any date `new Date()` reads, such as
 * "2026-12-07T14:30:00Z", or the property to a `Date`.
 *
 * From a day on, it counts days by the calendar, in the user's time zone,
 * rather than every 24 hours. So on a Wednesday at 1 in the morning, Monday
 * evening is "2 days ago" rather than "yesterday".
 *
 * It keeps itself current while it's connected, "1 minute ago" becoming "2
 * minutes ago". It renders again only when the text would change, or, from a
 * day on, at midnight.
 *
 * It's in the largest unit it's at least one of, rounded, from seconds to
 * years. It's formatted in the language of the nearest `lang`, or the
 * browser's when there's none, with `format-options`, such as `{ "style":
 * "short" }` for "3 min. ago". `numeric` is "auto" when unset, so it's
 * "yesterday" rather than "1 day ago" and "now" rather than "in 0 seconds".
 * Set it to "always" for numbers. A date that doesn't parse renders nothing.
 *
 * Style it through its part.
 *
 * @attr {Date|string} [datetime] - The date, as `new Date()` reads it, such as "2026-12-07T14:30:00Z". The property also takes a `Date`.
 * @attr {Intl.RelativeTimeFormatOptions} [format-options] - Formats it with `Intl.RelativeTimeFormat`, in the language of the nearest `lang`, using these options, such as `{ style: 'short' }`. The attribute is the options as JSON. `numeric` is "auto" when unset, so it's "yesterday" rather than "1 day ago".
 *
 * @csspart time - The time, its text how long ago or from now the date is
 */
export default class RelativeTime extends LitElement {
  /**
   * The date, as `new Date()` reads it, such as "2026-12-07T14:30:00Z". The
   * property also takes a `Date`.
   */
  @property({ attribute: 'datetime' })
  @required
  dateTime?: Date | string;

  /**
   * Formats it with `Intl.RelativeTimeFormat`, in the language of the nearest
   * `lang`, using these options, such as `{ style: 'short' }`. The attribute
   * is the options as JSON. `numeric` is "auto" when unset, so it's
   * "yesterday" rather than "1 day ago".
   */
  @property({ attribute: 'format-options', converter: formatOptionsConverter })
  formatOptions?: Intl.RelativeTimeFormatOptions;

  /** @internal Which version of Slab this is, for debugging. Not public API. */
  @property({ reflect: true })
  readonly version: string = slab.version;

  override connectedCallback() {
    super.connectedCallback();

    // The time it shows went stale while it was disconnected, and its timer
    // was cleared.
    this.requestUpdate();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.#timeout);
  }

  override render() {
    this.#delay = undefined;

    // It's required, so it's only unset where `@required` doesn't throw. It's
    // then now, as an unset Format Date is.
    const date = toDate(this.dateTime);

    if (!isValidDate(date)) {
      return html`<time part="time"
        ><!-- The time, its text how long ago or from now the date is --></time
      >`;
    }

    const now = new Date();
    const elapsed = date.getTime() - now.getTime();
    const days = calendarDays(now, date);

    // By the calendar from a day on. Until it's another day there, it's still
    // in hours, so 24 hours from midnight to midnight isn't "today".
    const isInDays =
      Math.abs(Math.round(elapsed / hour)) >= hoursInDay && days !== 0;

    const difference = isInDays ? days * day : elapsed;

    const index = units.findIndex(([, size, limit]) => {
      return (
        Math.abs(Math.round(difference / size)) < limit ||
        (size === hour && !isInDays)
      );
    });

    const found = units[index];

    // Narrowing rather than a guard. A year's limit is `Infinity`, so one
    // is always found.
    /* v8 ignore next 5 */
    if (!found) {
      return html`<time part="time"
        ><!-- The time, its text how long ago or from now the date is --></time
      >`;
    }

    const [unit, size] = found;

    // Days change at midnight, and a date in the future is in hours once it's
    // near enough. Hours can turn into days at midnight too.
    const untilHours = elapsed - (hoursInDay - 0.5) * hour;

    this.#delay = Math.min(
      untilMidnight(now),
      isInDays
        ? untilHours > 0
          ? untilHours
          : Infinity
        : untilCountChanges(elapsed, size, units[index - 1]),
    );

    return html`<time datetime=${date.toISOString()} part="time"
      ><!-- The time, its text how long ago or from now the date is -->${new Intl.RelativeTimeFormat(
        localeOf(this),
        {
          numeric: 'auto',
          ...this.formatOptions,
        },
      ).format(Math.round(difference / size), unit)}</time
    >`;
  }

  override updated() {
    clearTimeout(this.#timeout);

    if (this.#delay === undefined || !this.isConnected) {
      return;
    }

    this.#timeout = setTimeout(
      () => {
        this.requestUpdate();
      },
      Math.ceil(this.#delay) + 1,
    );
  }

  // How long until the text could change, from the last render. Unset when it
  // showed nothing.
  #delay?: number;

  #timeout?: ReturnType<typeof setTimeout>;
}

// How many days on the calendar `to` is from `from`, in the user's time zone.
// Rounded, since a day the clocks change on isn't 24 hours.
function calendarDays(from: Date, to: Date) {
  return Math.round((startOfDay(to) - startOfDay(from)) / day);
}

function startOfDay(date: Date) {
  return new Date(date).setHours(0, 0, 0, 0);
}

// How long until a count of `size` changes. That's when the difference next
// crosses a half unit, as "1 minute ago" turns into "2 minutes ago" at a
// minute and a half. A date in the future also changes to the unit below as
// it nears, as "in 1 minute" turns into "in 59 seconds" at 59.5 seconds.
function untilCountChanges(
  difference: number,
  size: number,
  below?: (typeof units)[number],
) {
  const elapsed = Math.abs(difference) % size;
  const half = size / 2;

  // Further away, so the count goes up.
  if (difference <= 0) {
    return (elapsed < half ? half : size + half) - elapsed;
  }

  // Closer, so the count goes down.
  const delay = elapsed > half ? elapsed - half : elapsed + half;

  if (!below) {
    return delay;
  }

  const [, belowSize, limit] = below;

  return Math.min(delay, difference - (limit - 0.5) * belowSize);
}

function untilMidnight(now: Date) {
  return new Date(now).setHours(24, 0, 0, 0) - now.getTime();
}
