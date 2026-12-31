// What Calendar gets from `Intl`, each made once for every Calendar on the
// page. Making a formatter takes far longer than formatting with one, and a
// month of days needs the same few over and over.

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
 * `calendar`, or else the locale's own, as `Intl` resolves it, so one it
 * doesn't know is the Gregorian.
 */
export function calendarSystemOf(locale?: string, calendar?: string): string {
  return memoize(calendarSystems, JSON.stringify([locale, calendar]), () => {
    let format: Intl.DateTimeFormat;

    try {
      format = new Intl.DateTimeFormat(locale, { calendar });
    } catch {
      // Not even the shape of a calendar's name, such as "not a calendar".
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
 * A locale's first day of the week, from 0 for Sunday. `Intl` counts them from
 * 1 for Monday to 7 for Sunday. Older Safari has a `weekInfo` getter rather
 * than `getWeekInfo()`, and a browser with neither starts on Sunday.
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
