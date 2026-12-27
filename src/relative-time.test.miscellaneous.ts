import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type RelativeTime from './relative-time.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-relative-time
        datetime="2026-12-07T12:00:00Z"
      ></slab-relative-time>`,
  );

  await expect(
    page.locator('slab-relative-time'),
  ).toBeInTheCustomElementRegistry('slab-relative-time');
});

test(
  'throws without a `datetime`',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-relative-time></slab-relative-time>`),
    ).rejects.toThrow();
  },
);

test(
  'says how long ago its date was in a `<time>`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.clock.setFixedTime(new Date('2026-12-07T12:00:00Z'));

    await render(
      () =>
        html`<slab-relative-time
          datetime="2026-12-07T11:57:00Z"
          lang="en-US"
        ></slab-relative-time>`,
    );

    const time = page.locator('slab-relative-time').getByText('3 minutes ago');

    await expect(time).toHaveJSProperty('tagName', 'TIME');
    await expect(time).toHaveAttribute('datetime', '2026-12-07T11:57:00.000Z');
    await expect(time).toHaveAttribute('part', 'time');
  },
);

test(
  'picks the largest unit it’s at least one of',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.clock.setFixedTime(new Date('2026-12-07T12:00:00Z'));

    await render(
      () =>
        html`<slab-relative-time
          datetime="2026-12-07T12:00:00Z"
          lang="en-US"
        ></slab-relative-time>`,
    );

    const host = page.locator('slab-relative-time');

    const expected: [string, string][] = [
      ['2026-12-07T12:00:00Z', 'now'],
      ['2026-12-07T11:59:30Z', '30 seconds ago'],
      ['2026-12-07T11:59:01Z', '59 seconds ago'],
      ['2026-12-07T11:59:00Z', '1 minute ago'],
      ['2026-12-07T11:00:31Z', '59 minutes ago'],
      ['2026-12-07T11:00:00Z', '1 hour ago'],
      ['2026-12-07T15:00:00Z', 'in 3 hours'],
      ['2026-12-06T12:00:00Z', 'yesterday'],
      ['2026-12-09T12:00:00Z', 'in 2 days'],
      ['2026-11-30T12:00:00Z', 'last week'],
      ['2026-11-16T12:00:00Z', '3 weeks ago'],
      ['2026-10-01T12:00:00Z', '2 months ago'],
      ['2026-01-01T12:00:00Z', '11 months ago'],
      ['2025-12-01T12:00:00Z', 'last year'],
      ['2031-12-07T12:00:00Z', 'in 5 years'],
    ];

    for (const [dateTime, text] of expected) {
      await host.evaluate<void, string, RelativeTime>((element, dateTime) => {
        element.dateTime = dateTime;
      }, dateTime);

      await expect(host).toHaveText(text);
    }
  },
);

test(
  'counts days by the calendar from a day on',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-relative-time
          datetime="2026-12-07T12:00:00"
          lang="en-US"
        ></slab-relative-time>`,
    );

    const host = page.locator('slab-relative-time');

    // Without a time zone, so they're in the browser's, as the calendar is.
    const expected: [string, string, string][] = [
      // 30 hours, but the day before yesterday.
      ['2026-12-09T01:00:00', '2026-12-07T19:00:00', '2 days ago'],
      ['2026-12-07T19:00:00', '2026-12-09T01:00:00', 'in 2 days'],
      // 47 hours, but yesterday.
      ['2026-12-09T23:30:00', '2026-12-08T00:30:00', 'yesterday'],
      ['2026-12-08T00:30:00', '2026-12-09T23:30:00', 'tomorrow'],
      // Less than a day is in hours, whichever day it was.
      ['2026-12-09T01:00:00', '2026-12-08T19:00:00', '6 hours ago'],
      // The same day.
      ['2026-12-09T23:50:00', '2026-12-09T00:05:00', '24 hours ago'],
      ['2026-12-09T00:05:00', '2026-12-09T23:50:00', 'in 24 hours'],
      // 6 days and 2 hours, but a week.
      ['2026-12-09T01:00:00', '2026-12-02T23:00:00', 'last week'],
    ];

    for (const [now, dateTime, text] of expected) {
      await page.clock.setFixedTime(new Date(now));

      await host.evaluate<void, string, RelativeTime>((element, dateTime) => {
        element.dateTime = new Date(dateTime);
      }, dateTime);

      await expect(host).toHaveText(text);
    }
  },
);

test(
  'counts another day at midnight',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.clock.install({ time: new Date('2026-12-08T22:00:00') });

    await render(
      () =>
        html`<div>
          <slab-relative-time
            data-test="past"
            datetime="2026-12-07T19:00:00"
            lang="en-US"
          ></slab-relative-time>
          <slab-relative-time
            data-test="future"
            datetime="2026-12-10T12:00:00"
            lang="en-US"
          ></slab-relative-time>
        </div>`,
    );

    await page.clock.pauseAt(new Date('2026-12-08T23:59:59'));

    const past = page.getByTestId('past');
    const future = page.getByTestId('future');

    await expect(past).toHaveText('yesterday');
    await expect(future).toHaveText('in 2 days');

    await page.clock.runFor(2000);
    await expect(past).toHaveText('2 days ago');
    await expect(future).toHaveText('tomorrow');

    // 23 hours and 29 minutes before it.
    await page.clock.runFor(12.5 * 60 * 60 * 1000 + 60_000);
    await expect(future).toHaveText('in 23 hours');
  },
);

test(
  'takes a `Date` as its `dateTime`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.clock.setFixedTime(new Date('2026-12-07T12:00:00Z'));

    await render(
      () =>
        html`<slab-relative-time
          datetime="2026-12-07T12:00:00Z"
          lang="en-US"
        ></slab-relative-time>`,
    );

    const host = page.locator('slab-relative-time');

    await host.evaluate<void, void, RelativeTime>((element) => {
      element.dateTime = new Date(Date.UTC(2026, 11, 7, 10));
    });

    await expect(host).toHaveText('2 hours ago');
  },
);

test(
  'formats with `format-options`',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await page.clock.setFixedTime(new Date('2026-12-07T12:00:00Z'));

    await render(
      () =>
        html`<slab-relative-time
          datetime="2026-12-06T12:00:00Z"
          .formatOptions=${{ numeric: 'always' } as const}
          lang="en-US"
        ></slab-relative-time>`,
    );

    const host = page.locator('slab-relative-time');

    await expect(host).toHaveText('1 day ago');

    await setAttribute(host, 'datetime', '2026-12-07T11:57:00Z');
    await setAttribute(host, 'format-options', '{ "style": "short" }');
    await expect(host).toHaveText('3 min. ago');
  },
);

test(
  'formats in the language of the nearest `lang`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.clock.setFixedTime(new Date('2026-12-07T12:00:00Z'));

    await render(
      () =>
        html`<div lang="es">
          <slab-relative-time
            datetime="2026-12-07T11:57:00Z"
          ></slab-relative-time>
        </div>`,
    );

    await expect(page.locator('slab-relative-time')).toHaveText(
      'hace 3 minutos',
    );
  },
);

test(
  'keeps itself current',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.clock.install({ time: new Date('2026-12-07T11:00:00Z') });

    await render(
      () =>
        html`<slab-relative-time
          datetime="2026-12-07T12:00:00Z"
          lang="en-US"
        ></slab-relative-time>`,
    );

    await page.clock.pauseAt(new Date('2026-12-07T12:00:00Z'));

    const host = page.locator('slab-relative-time');

    await expect(host).toHaveText('now');

    await page.clock.runFor(1000);
    await expect(host).toHaveText('1 second ago');

    await page.clock.runFor(88_000);
    await expect(host).toHaveText('1 minute ago');

    await page.clock.runFor(2000);
    await expect(host).toHaveText('2 minutes ago');

    await page.clock.runFor(2 * 60 * 60 * 1000);
    await expect(host).toHaveText('2 hours ago');
  },
);

test(
  'counts down to a date in the future',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.clock.install({ time: new Date('2026-12-07T11:00:00Z') });

    await render(
      () =>
        html`<slab-relative-time
          datetime="2026-12-07T12:03:20Z"
          lang="en-US"
        ></slab-relative-time>`,
    );

    await page.clock.pauseAt(new Date('2026-12-07T12:00:00Z'));

    const host = page.locator('slab-relative-time');

    // 3 minutes and 20 seconds.
    await expect(host).toHaveText('in 3 minutes');

    // 2 minutes and 31 seconds.
    await page.clock.runFor(49_000);
    await expect(host).toHaveText('in 3 minutes');

    // 2 minutes and 29 seconds.
    await page.clock.runFor(2000);
    await expect(host).toHaveText('in 2 minutes');

    // 60 seconds.
    await page.clock.runFor(89_000);
    await expect(host).toHaveText('in 1 minute');

    // 59 seconds.
    await page.clock.runFor(1000);
    await expect(host).toHaveText('in 59 seconds');

    await page.clock.runFor(59_000);
    await expect(host).toHaveText('now');

    await page.clock.runFor(1000);
    await expect(host).toHaveText('1 second ago');
  },
);

test(
  'stops keeping itself current while it’s disconnected',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.clock.install({ time: new Date('2026-12-07T11:00:00Z') });

    await render(
      () =>
        html`<div>
          <slab-relative-time
            datetime="2026-12-07T11:57:00Z"
            lang="en-US"
          ></slab-relative-time>
        </div>`,
    );

    await page.clock.pauseAt(new Date('2026-12-07T12:00:00Z'));

    const host = page.locator('slab-relative-time');

    await expect(host).toHaveText('3 minutes ago');

    const readText = () => {
      return page.evaluate(async () => {
        const element = document.querySelector(
          'slab-relative-time',
        ) as RelativeTime;

        await element.updateComplete;

        return element.shadowRoot?.textContent.trim();
      });
    };

    // Changed and removed at once, so it renders while it's disconnected.
    await page.evaluate(() => {
      const element = document.querySelector(
        'slab-relative-time',
      ) as RelativeTime;

      element.dateTime = '2026-12-07T11:56:00Z';
      element.remove();
      Object.assign(globalThis, { removed: element });
    });

    expect(
      await page.evaluate(async () => {
        const { removed } = globalThis as unknown as { removed: RelativeTime };

        await removed.updateComplete;

        return removed.shadowRoot?.textContent.trim();
      }),
    ).toBe('4 minutes ago');

    await page.clock.runFor(10 * 60 * 1000);

    expect(
      await page.evaluate(async () => {
        const { removed } = globalThis as unknown as { removed: RelativeTime };

        await removed.updateComplete;

        return removed.shadowRoot?.textContent.trim();
      }),
    ).toBe('4 minutes ago');

    await page.evaluate(() => {
      const { removed } = globalThis as unknown as { removed: RelativeTime };

      document.querySelector('div')?.append(removed);
    });

    expect(await readText()).toBe('14 minutes ago');
  },
);

test(
  'renders nothing for a date that doesn’t parse',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-relative-time datetime="not a date"></slab-relative-time>`,
    );

    const time = page.locator('slab-relative-time time');

    await expect(time).toHaveText('');
    await expect(time).not.toHaveAttribute('datetime');
  },
);
