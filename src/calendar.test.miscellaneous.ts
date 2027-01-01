import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type Calendar from './calendar.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-calendar></slab-calendar>`);

  await expect(page.locator('slab-calendar')).toBeInTheCustomElementRegistry(
    'slab-calendar',
  );
});

test(
  'shows the month with today in it, and marks today, when there is no value',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-calendar></slab-calendar>`);

    const today = await page.evaluate(() => {
      const now = new Date();

      return [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0'),
      ].join('-');
    });

    const cell = page.locator(`[data-date="${today}"]`);

    await expect(cell).toHaveAttribute('aria-current', 'date');
    await expect(cell).toHaveAttribute('tabindex', '0');
    await expect(cell).toHaveAttribute('aria-selected', 'false');
    await expect(cell).toHaveAttribute('part', 'day today');
  },
);

test(
  'shows the month of a `value` set programmatically, and ignores one that isn’t a date',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    // A day that's today also has a `today` part. A today in a month this
    // doesn't show keeps the parts below the same whatever day it runs.
    await page.clock.setFixedTime(new Date('2026-01-15T12:00:00'));

    await render(
      () => html`<slab-calendar value="2026-10-15"></slab-calendar>`,
    );

    const host = page.locator('slab-calendar');
    const heading = page.locator('[part="heading"]');

    await expect(page.locator('[data-date="2026-10-15"]')).toHaveAttribute(
      'part',
      'day selected',
    );

    await expect(host).not.toDispatchEvents(
      () => setProperty(host, 'value', '2027-03-04'),
      [{ type: 'change' }],
    );

    await expect(heading).toHaveText('March 2027');

    await setProperty(host, 'value', '2027-02-30');
    await expect(heading).toHaveText('March 2027');

    await setProperty(host, 'value', 'March');
    await expect(heading).toHaveText('March 2027');
  },
);

test(
  'starts its weeks on `week-start`, with empty cells around the month',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-calendar value="2026-02-01"></slab-calendar>`,
    );

    const host = page.locator('slab-calendar');
    const headers = page.getByRole('columnheader');

    // February 2026 starts on a Sunday and is exactly four weeks.
    await expect(headers.first()).toHaveAttribute('abbr', 'Sunday');
    await expect(page.locator('[part="empty"]')).toHaveCount(0);

    await setProperty(host, 'weekStart', 1);

    await expect(headers.first()).toHaveAttribute('abbr', 'Monday');
    await expect(headers.last()).toHaveAttribute('abbr', 'Sunday');

    // Six before the Sunday it starts on, and one after the Saturday it ends
    // on.
    await expect(page.locator('[part="empty"]')).toHaveCount(7);
  },
);

test(
  "starts its weeks on its language's first day of the week unless `week-start` is set",
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<div lang="en-GB">
            <slab-calendar data-test="gb" value="2026-02-01"></slab-calendar>
          </div>
          <div lang="en-US">
            <slab-calendar data-test="us" value="2026-02-01"></slab-calendar>
          </div>`,
    );

    const gb = page.locator('[data-test="gb"]');
    const us = page.locator('[data-test="us"]');

    await expect(gb.getByRole('columnheader').first()).toHaveAttribute(
      'abbr',
      'Monday',
    );

    await expect(us.getByRole('columnheader').first()).toHaveAttribute(
      'abbr',
      'Sunday',
    );

    await setProperty(gb, 'weekStart', 0);

    await expect(gb.getByRole('columnheader').first()).toHaveAttribute(
      'abbr',
      'Sunday',
    );

    await expect(gb).toHaveAttribute('week-start', '0');

    // Counted round the week, so 7 is Sunday again and -1 is Saturday.
    await setProperty(gb, 'weekStart', -1);

    await expect(gb.getByRole('columnheader').first()).toHaveAttribute(
      'abbr',
      'Saturday',
    );

    await setProperty(gb, 'weekStart', undefined);

    await expect(gb.getByRole('columnheader').first()).toHaveAttribute(
      'abbr',
      'Monday',
    );
  },
);

test(
  'shows the months of `calendar`, with Gregorian dates as its value',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await page.clock.setFixedTime(new Date('2026-01-15T12:00:00'));

    await render(
      () =>
        html`<div lang="en-US">
          <slab-calendar calendar="hebrew" value="2026-10-16"></slab-calendar>
        </div>`,
    );

    const host = page.locator('slab-calendar');
    const heading = page.locator('[part="heading"]');
    const days = page.locator('[part~="day"]');

    // 1 Heshvan 5787 is October 12th, 2026.
    await expect(heading).toHaveText('Heshvan 5787');
    await expect(days.first()).toHaveAttribute('data-date', '2026-10-12');
    await expect(days.first()).toHaveText('1');

    await expect(
      page.getByRole('gridcell', { name: 'Friday, 5 Heshvan 5787' }),
    ).toHaveAttribute('part', 'day selected');

    await page.getByRole('button', { name: 'Next month' }).click();
    await expect(heading).toHaveText('Kislev 5787');

    // A calendar `Intl` doesn't know, or that isn't the shape of one, is the
    // Gregorian.
    await setProperty(host, 'calendar', 'not a calendar');
    await expect(heading).toHaveText('November 2026');

    await setProperty(host, 'calendar', 'unknown');
    await expect(heading).toHaveText('November 2026');
  },
);

test(
  "uses its language's calendar system when `calendar` isn't set",
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div lang="fa">
          <slab-calendar value="2026-10-16"></slab-calendar>
        </div>`,
    );

    const days = page.locator('[part~="day"]');

    // Mehr 1405 runs from September 23rd to October 22nd, 2026, and its
    // weeks start on Saturday.
    await expect(days).toHaveCount(30);
    await expect(days.first()).toHaveAttribute('data-date', '2026-09-23');
    await expect(days.last()).toHaveAttribute('data-date', '2026-10-22');
    await expect(days.first()).toHaveText('۱');

    await expect(page.getByRole('columnheader').first()).toHaveAttribute(
      'abbr',
      'شنبه',
    );
  },
);

test(
  'shows a calendar’s short months, such as the Ethiopic Pagumen',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div lang="en-US">
          <slab-calendar calendar="ethiopic" value="2026-09-08"></slab-calendar>
        </div>`,
    );

    const days = page.locator('[part~="day"]');

    await expect(page.locator('[part="heading"]')).toContainText('Pagumen');

    await expect(days).toHaveCount(5);
    await expect(days.first()).toHaveAttribute('data-date', '2026-09-06');
    await expect(days.last()).toHaveAttribute('data-date', '2026-09-10');
  },
);

test(
  'uses the language of the nearest `lang`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div lang="fr">
          <slab-calendar value="2026-10-15"></slab-calendar>
        </div>`,
    );

    await expect(page.locator('[part="heading"]')).toHaveText('octobre 2026');

    await expect(
      page.getByRole('gridcell', { name: 'jeudi 15 octobre 2026' }),
    ).toBeVisible();
  },
);

test(
  "numbers its days in its language's digits",
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div lang="ar-EG">
          <slab-calendar value="2026-10-15"></slab-calendar>
        </div>`,
    );

    await expect(page.locator('[data-date="2026-10-15"]')).toHaveText('١٥');
  },
);

test(
  'can be extended and registered under another tag name',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    await page.evaluate(async () => {
      // In a variable rather than written inline: TypeScript resolves a
      // literal specifier as a module, and this is a path the dev server
      // serves rather than one TypeScript can resolve.
      const calendarPath = '/src/calendar.ts';

      const { default: Calendar } = (await import(calendarPath)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define('acme-calendar', class extends Calendar {});
      document.body.innerHTML = `<acme-calendar value='2026-10-15'></acme-calendar>`;
    });

    await expect(
      page.getByRole('grid', { name: 'October 2026' }),
    ).toBeVisible();
  },
);

test(
  'shows the month of a range `value`, and ignores one that isn’t a range',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    // A day that's today also has a `today` part. A today in a month this
    // doesn't show keeps the parts below the same whatever day it runs.
    await page.clock.setFixedTime(new Date('2026-01-15T12:00:00'));

    await render(
      () =>
        html`<slab-calendar
          range
          value="2026-10-30/2026-11-02"
        ></slab-calendar>`,
    );

    const host = page.locator('slab-calendar');
    const heading = page.locator('[part="heading"]');

    await expect(heading).toHaveText('October 2026');
    await expect(page.locator('[part~="selected"]')).toHaveCount(2);

    await expect(page.locator('[data-date="2026-10-30"]')).toHaveAttribute(
      'part',
      'day selected range-start',
    );

    await setProperty(host, 'value', '2027-03-04/2027-03-06');
    await expect(heading).toHaveText('March 2027');

    // Not a range, ending before it starts, and more than a start and an end.
    for (const value of [
      '2027-05-04',
      '2027-05-06/2027-05-04',
      '2027-05-04/2027-05-05/2027-05-06',
    ]) {
      await setProperty(host, 'value', value);
      await expect(heading).toHaveText('March 2027');
      await expect(page.locator('[part~="selected"]')).toHaveCount(0);
    }
  },
);

test(
  'drops a range half picked when `value` or `range` is set',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-calendar
          range
          value="2026-10-12/2026-10-16"
        ></slab-calendar>`,
    );

    const host = page.locator('slab-calendar');

    await page.locator('[data-date="2026-10-20"]').click();
    await expect(page.locator('[part~="preview"]')).toHaveCount(1);

    await setProperty(host, 'value', '2026-10-05/2026-10-06');
    await expect(page.locator('[part~="preview"]')).toHaveCount(0);
    await expect(page.locator('[part~="selected"]')).toHaveCount(2);

    await page.locator('[data-date="2026-10-20"]').click();
    await setProperty(host, 'range', false);
    await expect(page.locator('[part~="preview"]')).toHaveCount(0);

    // Without `range`, a click selects the day it's on.
    await page.locator('[data-date="2026-10-21"]').click();
    await expect(host).toHaveJSProperty('value', '2026-10-21');
  },
);

test(
  'shows as many months as `months`, from the one with the tabbable day',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-calendar months="3" value="2026-11-15"></slab-calendar>`,
    );

    const host = page.locator('slab-calendar');

    await expect(page.locator('[part="heading"]')).toHaveText(
      /November 2026.+January 2027/,
    );

    await expect(page.locator('[part="month-heading"]')).toHaveText([
      'November 2026',
      'December 2026',
      'January 2027',
    ]);

    await expect(page.getByRole('grid')).toHaveCount(3);

    await expect(
      page.getByRole('grid', { name: 'January 2027' }),
    ).toBeVisible();

    // A whole number of at least one, otherwise.
    await host.evaluate((element: Calendar) => {
      element.months = 0;
    });

    await expect(page.getByRole('grid')).toHaveCount(1);
    await expect(page.locator('[part="month-heading"]')).toHaveCount(0);

    await expect(
      page.getByRole('grid', { name: 'November 2026' }),
    ).toBeVisible();

    await host.evaluate((element: Calendar) => {
      element.months = 2.5;
    });

    await expect(page.getByRole('grid')).toHaveCount(2);

    await host.evaluate((element: Calendar) => {
      element.months = NaN;
    });

    await expect(page.getByRole('grid')).toHaveCount(1);
  },
);

test(
  'marks the days `isDateUnavailable` says are unavailable, and draws them again when it changes',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.clock.setFixedTime(new Date('2026-01-15T12:00:00'));

    await render(
      () =>
        html`<slab-calendar
          value="2026-10-15"
          .isDateUnavailable=${(date: string) =>
            [0, 6].includes(new Date(date).getUTCDay())}
        ></slab-calendar>`,
    );

    const host = page.locator('slab-calendar');

    await expect(page.locator('[part~="unavailable"]')).toHaveCount(9);

    await expect(page.locator('[data-date="2026-10-17"]')).toHaveAttribute(
      'part',
      'day unavailable',
    );

    await host.evaluate((element: Calendar) => {
      element.isDateUnavailable = (date) => date === '2026-10-15';
    });

    await expect(page.locator('[part~="unavailable"]')).toHaveCount(1);

    // Still selected, since it's `value`.
    await expect(page.locator('[data-date="2026-10-15"]')).toHaveAttribute(
      'part',
      'day selected unavailable',
    );

    await host.evaluate((element: Calendar) => {
      element.isDateUnavailable = undefined;
    });

    await expect(page.locator('[part~="unavailable"]')).toHaveCount(0);
  },
);

test(
  'ignores a `value`, `min` or `max` with a month or day that does not exist',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.clock.setFixedTime('2026-12-01T12:00:00');

    await render(
      () =>
        html`<slab-calendar
          label="Label"
          value="2026-13-45"
          min="2026-00-10"
          max="2026-14-01"
        ></slab-calendar>`,
    );

    await expect(page.getByRole('gridcell', { selected: true })).toHaveCount(0);

    await expect(page.locator('[data-date="2026-12-15"]')).toBeVisible();
  },
);

test(
  'takes its language from the page in a shadow root',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div data-test="host" lang="fr"></div>
          <slab-calendar value="2026-12-15"></slab-calendar>`,
    );

    await page.locator('[data-test="host"]').evaluate((element) => {
      const calendar = document.createElement('slab-calendar');

      calendar.setAttribute('value', '2026-12-15');
      document.querySelector('slab-calendar')?.remove();
      element.attachShadow({ mode: 'open' }).append(calendar);
    });

    await expect(page.getByRole('grid')).toHaveAccessibleName('décembre 2026');
  },
);

test(
  'has no range when its `value` is removed',
  { tag: '@miscellaneous' },
  async ({ removeAttribute, render, page }) => {
    await render(
      () =>
        html`<slab-calendar
          label="Label"
          range
          value="2026-12-01/2026-12-03"
        ></slab-calendar>`,
    );

    const host = page.locator('slab-calendar');

    await expect(page.getByRole('gridcell', { selected: true })).toHaveCount(3);
    await removeAttribute(host, 'value');
    await expect(page.getByRole('gridcell', { selected: true })).toHaveCount(0);
  },
);
