import { html } from 'lit';
import { type Page, expect, test } from './playwright/test.js';
import type SignaturePad from './signature-pad.js';
import secondFinger from './playwright/second-finger.js';

// Slab ships no styles, so the pad is as small as its content: nothing. Each
// test that draws on it gives it a size first, 200 by 100 pixels.

const getBox = async (page: Page) => {
  const box = await page.locator('[data-test="pad"]').boundingBox();

  return { x: box?.x ?? 0, y: box?.y ?? 0 };
};

// The alpha of the canvas's pixel at a point, in CSS pixels from the pad's
// top left, which is 0 where nothing's drawn.
const getAlphaAt = (page: Page, x: number, y: number) => {
  return page.locator('slab-signature-pad').evaluate(
    (element: SignaturePad, [x, y]) => {
      const canvas = element.shadowRoot?.querySelector('canvas');
      const context = canvas?.getContext('2d');
      const scale = devicePixelRatio;

      return (
        context?.getImageData(
          Math.round(x * scale),
          Math.round(y * scale),
          1,
          1,
        ).data[3] ?? -1
      );
    },
    [x, y] as const,
  );
};

test(
  'draws a stroke, and dispatches "input" and "change" once it ends',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-signature-pad::part(pad) {
              block-size: 100px;
              inline-size: 200px;
            }
          </style>
          <slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    const host = page.locator('slab-signature-pad');
    const { x, y } = await getBox(page);

    await page.mouse.move(x + 20, y + 50);
    await page.mouse.down();

    expect(
      await host.evaluate((element) => element.matches(':state(drawing)')),
    ).toBe(true);

    await expect(host).not.toDispatchEvents(
      () => page.mouse.move(x + 180, y + 50, { steps: 10 }),
      [{ type: 'input' }],
    );

    await expect(host).toDispatchEvents(
      () => page.mouse.up(),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    expect(
      await host.evaluate((element) => element.matches(':state(drawing)')),
    ).toBe(false);

    expect(
      await host.evaluate((element) => element.matches(':state(empty)')),
    ).toBe(false);

    const strokes = await host.evaluate(
      (element: SignaturePad) => element.strokes,
    );

    expect(strokes).toHaveLength(1);
    expect(strokes[0]?.length).toBeGreaterThan(2);
    expect(strokes[0]?.at(0)).toStrictEqual({ x: 20, y: 50 });
    expect(strokes[0]?.at(-1)).toStrictEqual({ x: 180, y: 50 });

    // Inked along the stroke, and nowhere else.
    expect(await getAlphaAt(page, 100, 50)).toBeGreaterThan(0);
    expect(await getAlphaAt(page, 100, 90)).toBe(0);

    await expect(page.getByRole('application')).toBeFocused();
  },
);

test('draws a dot when tapped', { tag: '@mouse' }, async ({ render, page }) => {
  await render(
    () =>
      html`<style>
          slab-signature-pad::part(pad) {
            block-size: 100px;
            inline-size: 200px;
          }
        </style>
        <slab-signature-pad label="Label"></slab-signature-pad>`,
  );

  const { x, y } = await getBox(page);

  await page.mouse.click(x + 40, y + 30);

  await expect(page.locator('slab-signature-pad')).toHaveJSProperty('strokes', [
    [{ x: 40, y: 30 }],
  ]);

  expect(await getAlphaAt(page, 40, 30)).toBeGreaterThan(0);
});

test(
  'adds a stroke to those already drawn',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-signature-pad::part(pad) {
              block-size: 100px;
              inline-size: 200px;
            }
          </style>
          <slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    const { x, y } = await getBox(page);

    await page.mouse.click(x + 40, y + 30);
    await page.mouse.click(x + 60, y + 30);

    await expect(page.locator('slab-signature-pad')).toHaveJSProperty(
      'strokes',
      [[{ x: 40, y: 30 }], [{ x: 60, y: 30 }]],
    );
  },
);

test(
  'is not drawn on when disabled or read-only, or with another button',
  { tag: '@mouse' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-signature-pad::part(pad) {
              block-size: 100px;
              inline-size: 200px;
            }
          </style>
          <slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    const host = page.locator('slab-signature-pad');
    const { x, y } = await getBox(page);

    await page.mouse.click(x + 40, y + 30, { button: 'right' });

    await setProperty(host, 'disabled', true);
    await page.mouse.click(x + 40, y + 30);

    await setProperty(host, 'disabled', false);
    await setProperty(host, 'readonly', true);
    await page.mouse.click(x + 40, y + 30);

    await expect(host).toHaveJSProperty('strokes', []);
  },
);

test(
  'is cleared by its Clear button',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-signature-pad::part(pad) {
              block-size: 100px;
              inline-size: 200px;
            }
          </style>
          <slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    const host = page.locator('slab-signature-pad');
    const button = page.getByRole('button', { name: 'Clear signature' });
    const { x, y } = await getBox(page);

    await expect(button).toBeDisabled();

    await page.mouse.click(x + 40, y + 30);
    await expect(button).toBeEnabled();

    await expect(host).toDispatchEvents(
      () => button.click(),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('strokes', []);
    await expect(host).toHaveJSProperty('value', '');
    await expect(button).toBeDisabled();
    await expect(page.getByRole('application')).toBeFocused();

    expect(await getAlphaAt(page, 40, 30)).toBe(0);

    expect(
      await host.evaluate((element) => element.matches(':state(empty)')),
    ).toBe(true);
  },
);

test(
  'keeps to the finger that started a drag',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-signature-pad {
              display: block;
              inline-size: 200px;
              margin: 20px;
            }
            slab-signature-pad::part(pad) {
              block-size: 100px;
              inline-size: 200px;
            }
          </style>
          <slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    const host = page.locator('slab-signature-pad');
    const target = page.locator('[part="pad"]');
    const box = await target.boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    await page.mouse.move(x + 20, y + 50);
    await page.mouse.down();

    await secondFinger(target, x + 20, y + 90);

    await expect(host).toDispatchEvents(async () => {
      await page.mouse.move(x + 180, y + 50);
      await page.mouse.up();
    }, [{ type: 'input' }, { type: 'change' }]);

    // One stroke, from where the mouse went down to where it was let go of.
    const strokes = await host.evaluate(
      (element: SignaturePad) => element.strokes,
    );

    expect(strokes).toHaveLength(1);
    expect(strokes[0]).toHaveLength(2);
    expect(strokes[0]?.[0]?.x).toBeCloseTo(20, 0);
    expect(strokes[0]?.[1]?.x).toBeCloseTo(180, 0);
  },
);
