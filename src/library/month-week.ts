// The "yyyy-mm" and "yyyy-Www" strings of native month and week inputs, and
// the numbers those inputs count them in, for Month Field and Week Field.
//
// Years are from 1 to 275760, the native inputs' range, written with at least
// four digits. Weeks are ISO 8601 weeks: they start on a Monday, and week 1 is
// the one with the year's first Thursday in it.

export const maxYear = 275_760;

const day = 86_400_000;

const week = 7 * day;

export interface Month {
  month: number;
  year: number;
}

export interface Week {
  week: number;
  year: number;
}

function pad(value: number, length: number) {
  return String(value).padStart(length, '0');
}

// Midnight UTC on a day. `Date.UTC()` reads years 0 to 99 as 1900 to 1999, so
// the year is set on its own.
export function utc(year: number, monthIndex: number, date: number): number {
  const value = new Date(Date.UTC(2000, monthIndex, date));

  value.setUTCFullYear(year);

  return value.getTime();
}

function isYear(year: number) {
  return Number.isInteger(year) && year >= 1 && year <= maxYear;
}

export function parseMonth(value = ''): Month | undefined {
  const match = /^(\d{4,})-(\d{2})$/.exec(value);

  if (!match) {
    return undefined;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);

  // Up to September 275760, the last month a `Date` reaches, as on a native
  // month input.
  return isYear(year) &&
    month >= 1 &&
    month <= 12 &&
    Number.isFinite(utc(year, month - 1, 1))
    ? { month, year }
    : undefined;
}

export function formatMonth({ month, year }: Month): string {
  return `${pad(year, 4)}-${pad(month, 2)}`;
}

// Months since January 1970, as a native month input's `valueAsNumber`.
export function monthToNumber({ month, year }: Month): number {
  return (year - 1970) * 12 + month - 1;
}

export function numberToMonth(value: number): Month | undefined {
  const year = 1970 + Math.floor(value / 12);
  const month = value - (year - 1970) * 12 + 1;

  return isYear(year) ? { month, year } : undefined;
}

// Midnight UTC on the Monday a week starts.
export function weekStart({ week: number, year }: Week): number {
  // January 4th is always in week 1.
  const january4 = utc(year, 0, 4);
  const weekday = (new Date(january4).getUTCDay() + 6) % 7;

  return january4 - weekday * day + (number - 1) * week;
}

export function weeksInYear(year: number): number {
  return (weekStart({ week: 1, year: year + 1 }) -
    weekStart({ week: 1, year })) /
    week ===
    53
    ? 53
    : 52;
}

// The week a moment's UTC day is in.
export function weekOf(time: number): Week | undefined {
  const date = new Date(time);

  // The week's Thursday, whose year is the week's.
  const thursday = new Date(
    time - ((date.getUTCDay() + 6) % 7) * day + 3 * day,
  );

  const year = thursday.getUTCFullYear();

  if (!isYear(year)) {
    return undefined;
  }

  const start = weekStart({ week: 1, year });

  return {
    week: Math.floor((thursday.getTime() - start) / week) + 1,
    year,
  };
}

export function parseWeek(value = ''): Week | undefined {
  const match = /^(\d{4,})-W(\d{2})$/.exec(value);

  if (!match) {
    return undefined;
  }

  const year = Number(match[1]);
  const number = Number(match[2]);

  // Up to week 37 of 275760, the last week a `Date` reaches, as on a native
  // week input.
  return isYear(year) &&
    number >= 1 &&
    number <= weeksInYear(year) &&
    Number.isFinite(new Date(weekStart({ week: number, year })).getTime())
    ? { week: number, year }
    : undefined;
}

export function formatWeek({ week: number, year }: Week): string {
  return `${pad(year, 4)}-W${pad(number, 2)}`;
}

// Weeks since the week of January 1st 1970, which is what a step counts
// from on a native week input with no `min`.
export function weekToNumber(value: Week): number {
  return (weekStart(value) - weekStart({ week: 1, year: 1970 })) / week;
}

export function numberToWeek(value: number): Week | undefined {
  return weekOf(weekStart({ week: 1, year: 1970 }) + value * week);
}

// The numbers either side of `value` that a step allows, counting from
// `base`, leaving out the one above when it's past `max`. Worked out here
// rather than with a number input's `stepUp()`, which browsers clamp to `max`
// differently.
export function stepNeighbors(
  value: number,
  base: number,
  step: number,
  max?: number,
): { lower: number; upper?: number } {
  const lower = base + Math.floor((value - base) / step) * step;
  const upper = lower + step;

  return {
    lower,
    upper: max === undefined || upper <= max ? upper : undefined,
  };
}

export { day as dayInMilliseconds, week as weekInMilliseconds };
