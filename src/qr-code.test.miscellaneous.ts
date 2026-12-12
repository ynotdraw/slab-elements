import { html } from 'lit';
import { expect, test } from './playwright/test.js';

// Its modules, by row, as "#" for dark and "." for light, read back from the
// path it draws, without the quiet zone.
function modules(host: import('@playwright/test').Locator) {
  return host.evaluate((element) => {
    const svg = element.shadowRoot?.querySelector('svg');
    const path = svg?.querySelector('path')?.getAttribute('d') ?? '';
    const size = Number(svg?.getAttribute('viewBox')?.split(' ').at(-1));
    const quietZone = Number(element.getAttribute('quiet-zone') ?? 4);
    const length = size - quietZone * 2;
    const dark = new Set<string>();

    for (const [, x, y, width] of path.matchAll(
      /M(\d+) (\d+)h(\d+)v1h-\d+z/g,
    )) {
      for (let offset = 0; offset < Number(width); offset++) {
        dark.add(
          `${String(Number(x) - quietZone + offset)},${String(Number(y) - quietZone)}`,
        );
      }
    }

    return Array.from({ length }, (_row, y) =>
      Array.from({ length }, (_column, x) =>
        dark.has(`${String(x)},${String(y)}`) ? '#' : '.',
      ).join(''),
    );
  });
}

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-qr-code value="Slab"></slab-qr-code>`);

  await expect(page.locator('slab-qr-code')).toBeInTheCustomElementRegistry(
    'slab-qr-code',
  );
});

test(
  'draws the code for its value',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-qr-code value="HELLO WORLD"></slab-qr-code>`);

    const host = page.locator('slab-qr-code');

    await expect(host.locator('svg')).toHaveAttribute('part', 'image');
    await expect(host.locator('path')).toHaveAttribute('part', 'modules');

    // As other encoders draw it, at version 1 with "medium" error correction,
    // its letters encoded as alphanumeric.
    expect(await modules(host)).toStrictEqual([
      '#######...#.#.#######',
      '#.....#.###...#.....#',
      '#.###.#...#.#.#.###.#',
      '#.###.#...#.#.#.###.#',
      '#.###.#.#.###.#.###.#',
      '#.....#..###..#.....#',
      '#######.#.#.#.#######',
      '.....................',
      '#.#.#.#..#..#...#..#.',
      '.####...#..#....#...#',
      '...#######.#..#.##...',
      '####.#.##..###.#.###.',
      '.#..####.#.#..###.#.#',
      '........#.#...#...#.#',
      '#######.....#..#.##..',
      '#.....#..##...##.#...',
      '#.###.#.##..#.#######',
      '#.###.#...##.#.#...#.',
      '#.###.#.####.###.#..#',
      '#.....#....###...#.##',
      '#######.##.#.###....#',
    ]);
  },
);

test(
  'draws a quiet zone of four modules around itself',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-qr-code value="HELLO WORLD"></slab-qr-code>`);

    const svg = page.locator('slab-qr-code').locator('svg');

    await expect(svg).toHaveAttribute('viewBox', '0 0 29 29');
    await expect(svg.locator('path')).toHaveAttribute('d', /^M4 4h7v1h-7z/);
  },
);

test(
  'draws a quiet zone as wide as `quiet-zone`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-qr-code quiet-zone="0" value="HELLO WORLD"></slab-qr-code>`,
    );

    const svg = page.locator('slab-qr-code').locator('svg');

    await expect(svg).toHaveAttribute('viewBox', '0 0 21 21');
    await expect(svg.locator('path')).toHaveAttribute('d', /^M0 0h7v1h-7z/);

    await page
      .locator('slab-qr-code')
      .evaluate((element) => element.setAttribute('quiet-zone', '-2'));

    await expect(svg).toHaveAttribute('viewBox', '0 0 21 21');

    await page
      .locator('slab-qr-code')
      .evaluate((element) => element.setAttribute('quiet-zone', '2'));

    await expect(svg).toHaveAttribute('viewBox', '0 0 25 25');
  },
);

test(
  'grows to fit a longer value',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-qr-code value="01234567"></slab-qr-code>`);

    const host = page.locator('slab-qr-code');
    const svg = host.locator('svg');

    // Digits, encoded as numeric, fit version 1.
    await expect(svg).toHaveAttribute('viewBox', '0 0 29 29');

    // Bytes of UTF-8 take version 2.
    await host.evaluate((element: HTMLElement & { value?: string }) => {
      element.value = 'https://slab-elements.dev/';
    });

    await expect(svg).toHaveAttribute('viewBox', '0 0 33 33');

    // From version 7 it carries its version too.
    await host.evaluate((element: HTMLElement & { value?: string }) => {
      element.value = 'a'.repeat(200);
    });

    await expect(svg).toHaveAttribute('viewBox', '0 0 65 65');
    const [firstRow] = await modules(host);
    expect(firstRow).toMatch(/^#######.+#######$/);
  },
);

test(
  'grows with more error correction',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-qr-code
          error-correction="high"
          value="https://slab-elements.dev/"
        ></slab-qr-code>`,
    );

    const host = page.locator('slab-qr-code');
    const svg = host.locator('svg');

    await expect(host).toHaveJSProperty('errorCorrection', 'high');
    await expect(svg).toHaveAttribute('viewBox', '0 0 41 41');

    await host.evaluate(
      (element: HTMLElement & { errorCorrection: string }) => {
        element.errorCorrection = 'low';
      },
    );

    await expect(host).toHaveAttribute('error-correction', 'low');
    await expect(svg).toHaveAttribute('viewBox', '0 0 33 33');
  },
);

test(
  'falls back to "medium" error correction for an unknown level',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-qr-code value="https://slab-elements.dev/"></slab-qr-code>`,
    );

    const host = page.locator('slab-qr-code');
    await setAttribute(host, 'error-correction', 'extreme');

    await expect(host.locator('svg')).toHaveAttribute('viewBox', '0 0 33 33');
  },
);

test(
  'throws when `value` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-qr-code error-correction="high"></slab-qr-code>`),
    ).rejects.toThrow();
  },
);

test(
  'throws when `value` is too long for a QR code',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-qr-code value="Slab"></slab-qr-code>`);

    const error = await page.locator('slab-qr-code').evaluate(
      async (
        element: HTMLElement & {
          updateComplete: Promise<boolean>;
          value?: string;
        },
      ) => {
        element.value = 'a'.repeat(2954);

        try {
          await element.updateComplete;
        } catch (error) {
          return error instanceof RangeError ? error.message : 'Wrong type';
        }

        return 'Nothing thrown';
      },
    );

    expect(error).toBe('The text is too long for a QR Code.');
  },
);
