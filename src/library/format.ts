import { type ComplexAttributeConverter } from 'lit';
import { langOf } from './strings.js';

/**
 * Reads a `format-options` attribute, `Intl` options as JSON. JSON that
 * doesn't parse, or isn't an object, is left unset, rather than throwing from
 * the attribute.
 */
export const formatOptionsConverter: ComplexAttributeConverter<
  object | undefined
> = {
  fromAttribute(value) {
    if (value === null) {
      return;
    }

    let options: unknown;

    try {
      options = JSON.parse(value);
    } catch {
      return;
    }

    return typeof options === 'object' &&
      options !== null &&
      !Array.isArray(options)
      ? options
      : undefined;
  },
};

/**
 * The language `Intl` formats an element in: its nearest `lang`, or the
 * browser's own when there's none.
 */
export function localeOf(element: Element) {
  return langOf(element) || undefined;
}

/**
 * A `datetime` as a `Date`: now when it's unset, a copy when it's a `Date`,
 * and a string parsed the way `new Date()` parses one, but for a date with no
 * time, such as "2026-12-07". `new Date()` reads that as midnight UTC, which
 * is the day before west of Greenwich. A `<time>`'s date has no time zone, so
 * it's read as midnight where the user is. An invalid date comes back
 * invalid, so check it with `isValidDate()`.
 */
export function toDate(dateTime: Date | string | null | undefined) {
  // Removing the attribute sets the property to `null`.
  if (dateTime === undefined || dateTime === null) {
    return new Date();
  }

  if (typeof dateTime === 'string') {
    const match = /^(\d{4,})-(\d{2})(?:-(\d{2}))?$/.exec(dateTime.trim());

    if (match) {
      const [, year, month, day = '01'] = match;

      // `setFullYear()` rather than the constructor, which reads years 0 to
      // 99 as 1900 to 1999.
      const date = new Date(0);
      date.setHours(0, 0, 0, 0);
      date.setFullYear(Number(year), Number(month) - 1, Number(day));

      return date;
    }
  }

  return new Date(dateTime);
}

export function isValidDate(date: Date) {
  return !Number.isNaN(date.getTime());
}
