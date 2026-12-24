import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type ColorArea from './color-area.js';
import secondFinger from './playwright/second-finger.js';

// Slab ships no styles, so the area is as small as its content: nothing. A
// test that presses or drags it gives it a size first. It's 200 by 100
// pixels, so each 2 pixels across is a percent of saturation and each pixel
// down a percent of brightness.

test(
  'moves the thumb to where the area is pressed',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-color-area {
              display: block;
              inline-size: 200px;
              margin: 20px;
            }

            slab-color-area::part(area) {
              block-size: 100px;
            }
          </style>
          <slab-color-area label="Label" value="#ff0000"></slab-color-area>`,
    );

    const host = page.locator('slab-color-area');
    const box = await page.locator('[data-test="area"]').boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    await expect(host).toDispatchEvents(
      () => page.mouse.click(x + 100, y + 50),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    const slider = page.getByRole('slider', { name: 'Label', exact: true });

    await expect(slider).toBeFocused();

    await expect(slider).toHaveAttribute(
      'aria-valuetext',
      'Saturation 50%, Brightness 50%',
    );

    await expect(host).toHaveJSProperty('value', '#804040');
  },
);

test(
  'moves the thumb when it is dragged, and dispatches "change" once',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-color-area {
              display: block;
              inline-size: 200px;
              margin: 20px;
            }

            slab-color-area::part(area) {
              block-size: 100px;
            }
          </style>
          <slab-color-area label="Label" value="#ff0000"></slab-color-area>`,
    );

    const host = page.locator('slab-color-area');
    const box = await page.locator('[data-test="area"]').boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    await page.mouse.move(x + 1, y + 1);
    await page.mouse.down();

    expect(
      await host.evaluate((element) => element.matches(':state(dragging)')),
    ).toBe(true);

    await expect(host).toDispatchEvents(async () => {
      await page.mouse.move(x + 60, y + 10);

      // Past the edge, where it stops.
      await page.mouse.move(x + 500, y + 500);
      await page.mouse.move(x + 100, y + 50);
      await page.mouse.up();
    }, [
      { type: 'input', bubbles: true, cancelable: false, composed: true },
      { type: 'input', bubbles: true, cancelable: false, composed: true },
      { type: 'input', bubbles: true, cancelable: false, composed: true },
      { type: 'change', bubbles: true, cancelable: false, composed: true },
    ]);

    expect(
      await host.evaluate((element) => element.matches(':state(dragging)')),
    ).toBe(false);

    await expect(
      page.getByRole('slider', { name: 'Label', exact: true }),
    ).toHaveAttribute('aria-valuetext', 'Saturation 50%, Brightness 50%');
  },
);

test(
  'does not dispatch "change" when a drag ends where it started',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-color-area {
              display: block;
              inline-size: 200px;
              margin: 20px;
            }

            slab-color-area::part(area) {
              block-size: 100px;
            }
          </style>
          <slab-color-area label="Label" value="#804040"></slab-color-area>`,
    );

    const host = page.locator('slab-color-area');
    const box = await page.locator('[data-test="area"]').boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    // A press first, so the color is one the pointer lands on exactly.
    await page.mouse.click(x + 100, y + 50);

    await expect(host).not.toDispatchEvents(async () => {
      await page.mouse.down();
      await page.mouse.move(x + 150, y + 20);
      await page.mouse.move(x + 100, y + 50);
      await page.mouse.up();
    }, [{ type: 'change' }]);
  },
);

test(
  'goes the other way when right-to-left',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-color-area {
              display: block;
              inline-size: 200px;
              margin: 20px;
            }

            slab-color-area::part(area) {
              block-size: 100px;
            }
          </style>
          <div dir="rtl">
            <slab-color-area label="Label" value="#ff0000"></slab-color-area>
          </div>`,
    );

    const box = await page.locator('[data-test="area"]').boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    await page.mouse.click(x + 50, y);

    await expect(
      page.getByRole('slider', { name: 'Label', exact: true }),
    ).toHaveValue('75');
  },
);

test(
  'ignores a press that is not the main button, and any press when disabled',
  { tag: '@mouse' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-color-area {
              display: block;
              inline-size: 200px;
              margin: 20px;
            }

            slab-color-area::part(area) {
              block-size: 100px;
            }
          </style>
          <slab-color-area label="Label" value="#ff0000"></slab-color-area>`,
    );

    const host = page.locator('slab-color-area');
    const box = await page.locator('[data-test="area"]').boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    await expect(host).not.toDispatchEvents(
      () => page.mouse.click(x + 20, y + 20, { button: 'right' }),
      [{ type: 'input' }],
    );

    await setProperty(host, 'disabled', true);

    await expect(host).not.toDispatchEvents(
      () => page.mouse.click(x + 20, y + 20),
      [{ type: 'input' }],
    );

    await expect(host).toHaveJSProperty('value', '#ff0000');
  },
);

test(
  'is focused when an outside label is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () => html`
        <label for="control">For</label>

        <label>
          <span>Around</span>
          <slab-color-area id="control" label="Label"></slab-color-area>
        </label>

        <button type="button">Elsewhere</button>
      `,
    );

    const focusable = page.locator('slab-color-area');

    await page.getByText('For', { exact: true }).click();
    await expect(focusable).toBeFocused();

    await page.getByRole('button', { name: 'Elsewhere' }).focus();
    await expect(focusable).not.toBeFocused();

    await page.getByText('Around', { exact: true }).click();
    await expect(focusable).toBeFocused();
  },
);

test(
  'keeps to the finger that started a drag',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-color-area {
              display: block;
              inline-size: 200px;
              margin: 20px;
            }
            slab-color-area::part(area) {
              block-size: 100px;
            }
          </style>
          <slab-color-area label="Label" value="#ff0000"></slab-color-area>`,
    );

    const host = page.locator('slab-color-area');
    const target = page.locator('[data-test="area"]');
    const box = await target.boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    await page.mouse.move(x + 20, y + 20);
    await page.mouse.down();

    const value = await host.evaluate((element: ColorArea) => element.value);

    await secondFinger(target, x + 180, y + 80);
    await expect(host).toHaveJSProperty('value', value);

    await expect(host).toDispatchEvents(async () => {
      await page.mouse.move(x + 100, y + 50);
      await page.mouse.up();
    }, [{ type: 'input' }, { type: 'change' }]);

    await expect(host).not.toHaveJSProperty('value', value);
  },
);
