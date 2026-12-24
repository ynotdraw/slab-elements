import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type AngleSlider from './angle-slider.js';
import secondFinger from './playwright/second-finger.js';

// Slab ships no styles, so the dial is as small as its content: nothing. A
// test that presses or drags it gives it a size first: 200 pixels across, with
// its center 100 pixels in.

test(
  'moves the thumb to the angle where the dial is pressed',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-angle-slider {
              display: block;
              inline-size: 200px;
              margin: 20px;
            }
          </style>
          <slab-angle-slider label="Label" value="0"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');
    const box = await page.locator('[data-test="dial"]').boundingBox();
    const x = (box?.x ?? 0) + 100;
    const y = (box?.y ?? 0) + 100;

    await expect(host).toDispatchEvents(
      () => page.mouse.click(x + 69.28, y + 40),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    const slider = page.getByRole('slider', { name: 'Label' });

    await expect(slider).toBeFocused();
    await expect(slider).toHaveValue('120');
    await expect(host).toHaveJSProperty('value', '120');
  },
);

test(
  'moves the thumb when it is dragged, and dispatches "change" once',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-angle-slider {
              display: block;
              inline-size: 200px;
              margin: 20px;
            }
          </style>
          <slab-angle-slider label="Label" value="0"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');
    const box = await page.locator('[data-test="dial"]').boundingBox();
    const x = (box?.x ?? 0) + 100;
    const y = (box?.y ?? 0) + 100;

    await page.mouse.move(x, y - 80);
    await page.mouse.down();

    expect(
      await host.evaluate((element) => element.matches(':state(dragging)')),
    ).toBe(true);

    await expect(host).toDispatchEvents(async () => {
      // Around the dial, and outside it, where its angle is what counts.
      await page.mouse.move(x + 80, y);
      await page.mouse.move(x + 300, y + 300);
      await page.mouse.move(x, y + 80);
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

    await expect(page.getByRole('slider', { name: 'Label' })).toHaveValue(
      '180',
    );
  },
);

test(
  'does not dispatch "change" when a drag ends where it started',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-angle-slider {
              display: block;
              inline-size: 200px;
              margin: 20px;
            }
          </style>
          <slab-angle-slider label="Label" value="120"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');
    const box = await page.locator('[data-test="dial"]').boundingBox();
    const x = (box?.x ?? 0) + 100;
    const y = (box?.y ?? 0) + 100;

    await expect(host).not.toDispatchEvents(async () => {
      await page.mouse.move(x + 69.28, y + 40);
      await page.mouse.down();
      await page.mouse.move(x - 80, y);
      await page.mouse.move(x + 69.28, y + 40);
      await page.mouse.up();
    }, [{ type: 'change' }]);
  },
);

test(
  'ignores a press that is not the main button, and any press when disabled',
  { tag: '@mouse' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-angle-slider {
              display: block;
              inline-size: 200px;
              margin: 20px;
            }
          </style>
          <slab-angle-slider label="Label" value="0"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');
    const box = await page.locator('[data-test="dial"]').boundingBox();
    const x = (box?.x ?? 0) + 100;
    const y = (box?.y ?? 0) + 100;

    await expect(host).not.toDispatchEvents(
      () => page.mouse.click(x + 80, y, { button: 'right' }),
      [{ type: 'input' }],
    );

    await setProperty(host, 'disabled', true);

    await expect(host).not.toDispatchEvents(
      () => page.mouse.click(x + 69.28, y + 40),
      [{ type: 'input' }],
    );

    await expect(host).toHaveJSProperty('value', '0');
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
          <slab-angle-slider id="control" label="Label"></slab-angle-slider>
        </label>

        <button type="button">Elsewhere</button>
      `,
    );

    const focusable = page.locator('slab-angle-slider');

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
            slab-angle-slider {
              display: block;
              inline-size: 200px;
              margin: 20px;
            }
          </style>
          <slab-angle-slider label="Label" value="0"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');
    const target = page.locator('[data-test="dial"]');
    const box = await target.boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    await page.mouse.move(x + 100, y + 20);
    await page.mouse.down();

    const value = await host.evaluate((element: AngleSlider) => element.value);

    await secondFinger(target, x + 100, y + 180);
    await expect(host).toHaveJSProperty('value', value);

    await expect(host).toDispatchEvents(async () => {
      await page.mouse.move(x + 180, y + 100);
      await page.mouse.up();
    }, [{ type: 'input' }, { type: 'change' }]);

    await expect(host).not.toHaveJSProperty('value', value);
  },
);
