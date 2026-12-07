import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type FormatNumber from './format-number.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-format-number></slab-format-number>`);

  await expect(
    page.locator('slab-format-number'),
  ).toBeInTheCustomElementRegistry('slab-format-number');
});

test(
  'formats its value in a `<data>`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-format-number
          lang="en-US"
          value="1234.5"
        ></slab-format-number>`,
    );

    const data = page.locator('slab-format-number').getByText('1,234.5');

    await expect(data).toHaveJSProperty('tagName', 'DATA');
    await expect(data).toHaveAttribute('value', '1234.5');
    await expect(data).toHaveAttribute('part', 'data');
  },
);

test('is 0 when unset', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () => html`<slab-format-number lang="en-US"></slab-format-number>`,
  );

  await expect(page.locator('slab-format-number')).toHaveText('0');
});

test(
  'formats its value with `format-options`',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-format-number
          .formatOptions=${{ style: 'currency', currency: 'USD' } as const}
          lang="en-US"
          value="1234.5"
        ></slab-format-number>`,
    );

    const host = page.locator('slab-format-number');

    await expect(host).toHaveText('$1,234.50');

    await setAttribute(host, 'format-options', '{ "style": "percent" }');
    await setAttribute(host, 'value', '0.12');
    await expect(host).toHaveText('12%');

    await host.evaluate<void, void, FormatNumber>((element) => {
      element.formatOptions = { style: 'unit', unit: 'kilometer' };
      element.value = 3.2;
    });

    await expect(host).toHaveText('3.2 km');
  },
);

test(
  'formats in the language of the nearest `lang`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div lang="de">
          <slab-format-number value="1234.5"></slab-format-number>
        </div>`,
    );

    await expect(page.locator('slab-format-number')).toHaveText('1.234,5');
  },
);

test(
  'renders nothing for a value that isn’t a number',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(() => html`<slab-format-number></slab-format-number>`);
    await setAttribute(page.locator('slab-format-number'), 'value', 'many');

    const data = page.locator('slab-format-number data');

    await expect(data).toHaveText('');
    await expect(data).not.toHaveAttribute('value');
  },
);
