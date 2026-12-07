import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type FormatDate from './format-date.js';

// West of Greenwich, where reading "2026-12-07" as midnight UTC would make it
// December 6th. Tests that format an instant set their own `timeZone`.
test.use({ timezoneId: 'America/Los_Angeles' });

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-format-date></slab-format-date>`);

  await expect(page.locator('slab-format-date')).toBeInTheCustomElementRegistry(
    'slab-format-date',
  );
});

test(
  'formats its date in a `<time>` with `Intl`’s defaults',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-format-date
          datetime="2026-12-07T15:30:00Z"
          .formatOptions=${{ timeZone: 'UTC' } as const}
          lang="en-US"
        ></slab-format-date>`,
    );

    const time = page.locator('slab-format-date').getByText('12/7/2026');

    await expect(time).toHaveJSProperty('tagName', 'TIME');
    await expect(time).toHaveAttribute('datetime', '2026-12-07T15:30:00.000Z');
    await expect(time).toHaveAttribute('part', 'time');
  },
);

test(
  'formats its date with `format-options`',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-format-date
          datetime="2026-12-07T15:30:00Z"
          .formatOptions=${{ dateStyle: 'long', timeZone: 'UTC' } as const}
          lang="en-US"
        ></slab-format-date>`,
    );

    const host = page.locator('slab-format-date');

    await expect(host).toHaveText('December 7, 2026');

    await setAttribute(
      host,
      'format-options',
      '{ "weekday": "long", "timeZone": "Asia/Tokyo" }',
    );

    await expect(host).toHaveText('Tuesday');
  },
);

test(
  'reads a date with no time as that day where the user is',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div lang="en-US">
          <slab-format-date
            datetime="2026-12-07"
            .formatOptions=${{ dateStyle: 'long' } as const}
          ></slab-format-date>
          <slab-format-date
            datetime="2026-12"
            .formatOptions=${{ month: 'long', year: 'numeric' } as const}
          ></slab-format-date>
          <slab-format-date
            datetime="0050-03-01"
            .formatOptions=${{ dateStyle: 'long' } as const}
          ></slab-format-date>
        </div>`,
    );

    const hosts = page.locator('slab-format-date');
    const day = hosts.nth(0);
    const month = hosts.nth(1);
    const year = hosts.nth(2);

    await expect(day).toHaveText('December 7, 2026');
    await expect(month).toHaveText('December 2026');
    await expect(year).toHaveText('March 1, 50');

    const midnight = await page.evaluate(() => {
      return new Date(2026, 11, 7).toISOString();
    });

    await expect(day.locator('time')).toHaveAttribute('datetime', midnight);
  },
);

test(
  'takes a `Date` as its `dateTime`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-format-date
          .formatOptions=${{ dateStyle: 'medium', timeZone: 'UTC' } as const}
          lang="en-US"
        ></slab-format-date>`,
    );

    const host = page.locator('slab-format-date');

    await host.evaluate<void, void, FormatDate>((element) => {
      element.dateTime = new Date(Date.UTC(2027, 0, 15, 9));
    });

    await expect(host).toHaveText('Jan 15, 2027');

    await expect(host.locator('time')).toHaveAttribute(
      'datetime',
      '2027-01-15T09:00:00.000Z',
    );
  },
);

test(
  'formats in the language of the nearest `lang`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div lang="fr">
          <slab-format-date
            datetime="2026-12-07"
            .formatOptions=${{ dateStyle: 'long' } as const}
          ></slab-format-date>
        </div>`,
    );

    await expect(page.locator('slab-format-date')).toHaveText(
      '7 décembre 2026',
    );
  },
);

test(
  'is now when its `datetime` is unset',
  { tag: '@miscellaneous' },
  async ({ render, page, removeAttribute }) => {
    await page.clock.setFixedTime(new Date('2026-03-04T12:00:00Z'));

    await render(
      () =>
        html`<slab-format-date
          datetime="2026-12-07T15:30:00Z"
          .formatOptions=${{ timeZone: 'UTC' } as const}
          lang="en-US"
        ></slab-format-date>`,
    );

    const host = page.locator('slab-format-date');

    await removeAttribute(host, 'datetime');

    await expect(host).toHaveText('3/4/2026');
  },
);

test(
  'renders nothing for a date that doesn’t parse',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-format-date datetime="not a date"></slab-format-date>`,
    );

    const time = page.locator('slab-format-date time');

    await expect(time).toHaveText('');
    await expect(time).not.toHaveAttribute('datetime');
  },
);

test(
  'ignores `format-options` that aren’t an object of JSON',
  { tag: '@miscellaneous' },
  async ({ render, page, removeAttribute, setAttribute }) => {
    await render(
      () =>
        html`<slab-format-date
          datetime="2026-12-07"
          .formatOptions=${{ dateStyle: 'long' } as const}
          lang="en-US"
        ></slab-format-date>`,
    );

    const host = page.locator('slab-format-date');

    for (const value of ['{ dateStyle: long }', '[]', '"long"', 'null']) {
      await setAttribute(host, 'format-options', value);
      await expect(host).toHaveText('12/7/2026');
      await setAttribute(host, 'format-options', '{ "dateStyle": "long" }');
      await expect(host).toHaveText('December 7, 2026');
    }

    await removeAttribute(host, 'format-options');
    await expect(host).toHaveText('12/7/2026');
  },
);
