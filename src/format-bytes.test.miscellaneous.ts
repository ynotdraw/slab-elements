import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type FormatBytes from './format-bytes.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-format-bytes></slab-format-bytes>`);

  await expect(
    page.locator('slab-format-bytes'),
  ).toBeInTheCustomElementRegistry('slab-format-bytes');
});

test(
  'formats its value in a `<data>`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-format-bytes
          lang="en-US"
          value="1500000"
        ></slab-format-bytes>`,
    );

    const data = page.locator('slab-format-bytes').getByText('1.5 MB');

    await expect(data).toHaveJSProperty('tagName', 'DATA');
    await expect(data).toHaveAttribute('value', '1500000');
    await expect(data).toHaveAttribute('part', 'data');
  },
);

test(
  'picks the largest unit it’s at least one of',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-format-bytes lang="en-US"></slab-format-bytes>`,
    );

    const host = page.locator('slab-format-bytes');

    const expected: [number, string][] = [
      [0, '0 byte'],
      [999, '999 byte'],
      [1000, '1 kB'],
      [1234, '1.2 kB'],
      [999_940, '999.9 kB'],
      [999_960, '1 MB'],
      [2.5e9, '2.5 GB'],
      [7e12, '7 TB'],
      [3e15, '3 PB'],
      [4e18, '4,000 PB'],
      [-1500, '-1.5 kB'],
      [0.5, '0.5 byte'],
    ];

    for (const [value, text] of expected) {
      await host.evaluate<void, number, FormatBytes>((element, value) => {
        element.value = value;
      }, value);

      await expect(host).toHaveText(text);
    }
  },
);

test(
  'formats bits when its `unit` is "bit"',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-format-bytes
          lang="en-US"
          unit="bit"
          value="320000"
        ></slab-format-bytes>`,
    );

    const host = page.locator('slab-format-bytes');

    await expect(host).toHaveText('320 kb');

    // `Intl` has no petabit.
    await setAttribute(host, 'value', '5e15');
    await expect(host).toHaveText('5,000 Tb');
  },
);

test(
  'writes its unit as `unit-display` says',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-format-bytes
          lang="en-US"
          unit-display="long"
          value="1500000"
        ></slab-format-bytes>`,
    );

    const host = page.locator('slab-format-bytes');

    await expect(host).toHaveText('1.5 megabytes');

    await setAttribute(host, 'unit-display', 'narrow');
    await expect(host).toHaveText('1.5MB');
  },
);

test(
  'takes more options from `format-options`',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-format-bytes
          .formatOptions=${{ maximumFractionDigits: 2, unit: 'liter', style: 'percent' } as const}
          lang="en-US"
          value="1234567"
        ></slab-format-bytes>`,
    );

    const host = page.locator('slab-format-bytes');

    await expect(host).toHaveText('1.23 MB');

    await setAttribute(host, 'value', '999996');
    await expect(host).toHaveText('1 MB');

    await setAttribute(
      host,
      'format-options',
      '{ "maximumFractionDigits": 0 }',
    );

    await setAttribute(host, 'value', '999400');
    await expect(host).toHaveText('999 kB');
  },
);

test(
  'formats in the language of the nearest `lang`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div lang="de">
          <slab-format-bytes value="1500000"></slab-format-bytes>
        </div>`,
    );

    await expect(page.locator('slab-format-bytes')).toHaveText('1,5 MB');
  },
);

test(
  'renders nothing for a value that isn’t a number',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(() => html`<slab-format-bytes></slab-format-bytes>`);
    await setAttribute(page.locator('slab-format-bytes'), 'value', 'lots');

    const data = page.locator('slab-format-bytes data');

    await expect(data).toHaveText('');
    await expect(data).not.toHaveAttribute('value');
  },
);

test(
  'takes a `minimumFractionDigits` above its own maximum',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-format-bytes
          format-options='{ "minimumFractionDigits": 2 }'
          lang="en-US"
          value="1500000"
        ></slab-format-bytes>`,
    );

    await expect(page.locator('slab-format-bytes')).toHaveText('1.50 MB');
  },
);
