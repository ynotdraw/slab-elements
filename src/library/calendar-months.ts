const DAY = 24 * 60 * 60 * 1000;

// Calendars whose months and days are the Gregorian calendar's, and that only
// count years differently.
const gregorianMonths = new Set([
  'buddhist',
  'gregory',
  'iso8601',
  'japanese',
  'roc',
]);

// The months of a calendar system, such as the Hebrew or the Persian, over
// days at midnight UTC. Days are still JavaScript dates, so the days between
// two of them, and the day of the week, are the same in every calendar. Only
// where a month starts and how long it is differ.
export interface CalendarMonths {
  // The same day of the month that many months later or earlier, or the
  // last day of a shorter month.
  addMonths(date: Date, months: number): Date;

  // The day of the month, from 1.
  dayOfMonth(date: Date): number;

  // The first day of the month.
  startOfMonth(date: Date): Date;
}

const gregorian: CalendarMonths = {
  addMonths(date, months) {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + months;
    const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

    return new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), last)));
  },

  dayOfMonth(date) {
    return date.getUTCDate();
  },

  startOfMonth(date) {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth()));
  },
};

const cache = new Map<string, CalendarMonths>();

// The months of `calendar`, an `Intl` calendar such as "hebrew", as
// `Intl.DateTimeFormat`'s `resolvedOptions()` names it.
export default function calendarMonths(calendar: string): CalendarMonths {
  if (gregorianMonths.has(calendar)) {
    return gregorian;
  }

  let months = cache.get(calendar);

  if (!months) {
    months = otherMonths(calendar);
    cache.set(calendar, months);
  }

  return months;
}

// Any other calendar's, worked out from the day of the month `Intl` gives each
// day, since there's no Temporal to ask. Months are 29 to 31 days long, apart
// from the short 13th month of the Coptic and Ethiopic calendars.
function otherMonths(calendar: string): CalendarMonths {
  const formatDay = new Intl.DateTimeFormat('en', {
    calendar,
    day: 'numeric',
    numberingSystem: 'latn',
    timeZone: 'UTC',
  });

  const days = new Map<number, number>();

  const dayOfMonth = (date: Date) => {
    const time = date.getTime();
    let day = days.get(time);

    if (day === undefined) {
      day = Number(
        formatDay.formatToParts(date).find(({ type }) => type === 'day')?.value,
      );

      days.set(time, day);
    }

    return day;
  };

  const startOfMonth = (date: Date) => addDays(date, 1 - dayOfMonth(date));

  // The first day of the month after the one starting on `start`.
  const nextStart = (start: Date) => {
    // A month of 29 days or more ends 29 to 31 days in, so 31 days in is
    // early in the month after.
    if (dayOfMonth(addDays(start, 28)) === 29) {
      return startOfMonth(addDays(start, 31));
    }

    let next = addDays(start, 1);

    while (dayOfMonth(next) !== 1) {
      next = addDays(next, 1);
    }

    return next;
  };

  return {
    addMonths(date, months) {
      let start = startOfMonth(date);

      for (let index = 0; index < Math.abs(months); index++) {
        start =
          months > 0 ? nextStart(start) : startOfMonth(addDays(start, -1));
      }

      const length = Math.round(
        (nextStart(start).getTime() - start.getTime()) / DAY,
      );

      return addDays(start, Math.min(dayOfMonth(date), length) - 1);
    },

    dayOfMonth,
    startOfMonth,
  };
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY);
}
