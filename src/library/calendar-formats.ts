// Creating an `Intl` formatter is slow, and a Calendar uses the same few for
// every day it renders. So each one is created once, then reused by every
// Calendar on the page.

const calendarSystems = new Map<string, string>();

const dateFormats = new Map<string, Intl.DateTimeFormat>();

const firstDays = new Map<string, number>();

const numberFormats = new Map<string, Intl.NumberFormat>();

function memoize<T>(cache: Map<string, T>, key: string, create: () => T): T {
  let value = cache.get(key);

  if (value === undefined) {
    value = create();
    cache.set(key, value);
  }

  return value;
}

/**
 * The calendar system to use, such as "gregory". Falls back to the locale's
 * own when `calendar` is missing or isn't one the browser supports.
 */
export function calendarSystemOf(locale?: string, calendar?: string): string {
  return memoize(calendarSystems, JSON.stringify([locale, calendar]), () => {
    let format: Intl.DateTimeFormat;

    try {
      format = new Intl.DateTimeFormat(locale, { calendar });
    } catch {
      // `Intl` throws when `calendar` is malformed, such as "not a calendar".
      format = new Intl.DateTimeFormat(locale);
    }

    return format.resolvedOptions().calendar;
  });
}

export function dateFormatOf(
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  return memoize(dateFormats, JSON.stringify([locale, options]), () => {
    return new Intl.DateTimeFormat(locale, options);
  });
}

/**
 * The locale's first day of the week, where 0 is Sunday. `Intl` uses 1 for
 * Monday through 7 for Sunday, so 7 becomes 0. Older versions of Safari have
 * `weekInfo` instead of `getWeekInfo()`. Browsers with neither get Sunday.
 */
export function firstDayOf(locale?: string): number {
  return memoize(firstDays, String(locale), () => {
    const resolved = new Intl.Locale(
      new Intl.DateTimeFormat(locale).resolvedOptions().locale,
    ) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };

    /* v8 ignore next */
    const info = resolved.getWeekInfo?.() ?? resolved.weekInfo;

    /* v8 ignore next */
    return (info?.firstDay ?? 0) % 7;
  });
}

export function numberFormatOf(locale?: string): Intl.NumberFormat {
  return memoize(numberFormats, String(locale), () => {
    return new Intl.NumberFormat(locale);
  });
}
