import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type ColorSlider from './color-slider.js';
import secondFinger from './playwright/second-finger.js';

// Slab ships no styles, so the track is as small as its content: nothing. A
// test that presses or drags it gives it a size first. It's 360 pixels wide,
// so each pixel is a degree of hue.

test(
  'moves the thumb to where the track is pressed',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-color-slider {
              display: block;
              inline-size: 360px;
              margin: 20px;
            }

            slab-color-slider::part(track) {
              block-size: 10px;
            }
          </style>
          <slab-color-slider
            label="Label"
            value="#ff0000"
          ></slab-color-slider>`,
    );

    const host = page.locator('slab-color-slider');
    const box = await page.locator('[data-test="track"]').boundingBox();
    const x = box?.x ?? 0;
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;

    await expect(host).toDispatchEvents(
      () => page.mouse.click(x + 120, y),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    const slider = page.getByRole('slider', { name: 'Label' });

    await expect(slider).toBeFocused();
    await expect(slider).toHaveValue('120');
    await expect(host).toHaveJSProperty('value', '#00ff00');
  },
);

test(
  'moves the thumb when it is dragged, and dispatches "change" once',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-color-slider {
              display: block;
              inline-size: 360px;
              margin: 20px;
            }

            slab-color-slider::part(track) {
              block-size: 10px;
            }
          </style>
          <slab-color-slider
            label="Label"
            value="#ff0000"
          ></slab-color-slider>`,
    );

    const host = page.locator('slab-color-slider');
    const box = await page.locator('[data-test="track"]').boundingBox();
    const x = box?.x ?? 0;
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;

    await page.mouse.move(x + 1, y);
    await page.mouse.down();

    expect(
      await host.evaluate((element) => element.matches(':state(dragging)')),
    ).toBe(true);

    await expect(host).toDispatchEvents(async () => {
      await page.mouse.move(x + 60, y);

      // Past the end, where it stops.
      await page.mouse.move(x + 500, y);
      await page.mouse.move(x + 180, y);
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
            slab-color-slider {
              display: block;
              inline-size: 360px;
              margin: 20px;
            }

            slab-color-slider::part(track) {
              block-size: 10px;
            }
          </style>
          <slab-color-slider
            label="Label"
            value="#00ff00"
          ></slab-color-slider>`,
    );

    const host = page.locator('slab-color-slider');
    const box = await page.locator('[data-test="track"]').boundingBox();
    const x = box?.x ?? 0;
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;

    await expect(host).not.toDispatchEvents(async () => {
      await page.mouse.move(x + 120, y);
      await page.mouse.down();
      await page.mouse.move(x + 200, y);
      await page.mouse.move(x + 120, y);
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
            slab-color-slider {
              display: block;
              inline-size: 360px;
              margin: 20px;
            }

            slab-color-slider::part(track) {
              block-size: 10px;
            }
          </style>
          <div dir="rtl">
            <slab-color-slider
              label="Label"
              value="#ff0000"
            ></slab-color-slider>
          </div>`,
    );

    const box = await page.locator('[data-test="track"]').boundingBox();
    const x = box?.x ?? 0;
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;

    await page.mouse.click(x + 240, y);

    await expect(page.getByRole('slider', { name: 'Label' })).toHaveValue(
      '120',
    );
  },
);

test(
  'ignores a press that is not the main button, and any press when disabled',
  { tag: '@mouse' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-color-slider {
              display: block;
              inline-size: 360px;
              margin: 20px;
            }

            slab-color-slider::part(track) {
              block-size: 10px;
            }
          </style>
          <slab-color-slider
            label="Label"
            value="#ff0000"
          ></slab-color-slider>`,
    );

    const host = page.locator('slab-color-slider');
    const box = await page.locator('[data-test="track"]').boundingBox();
    const x = box?.x ?? 0;
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;

    await expect(host).not.toDispatchEvents(
      () => page.mouse.click(x + 120, y, { button: 'right' }),
      [{ type: 'input' }],
    );

    await setProperty(host, 'disabled', true);

    await expect(host).not.toDispatchEvents(
      () => page.mouse.click(x + 120, y),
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
          <slab-color-slider id="control" label="Label"></slab-color-slider>
        </label>

        <button type="button">Elsewhere</button>
      `,
    );

    const focusable = page.locator('slab-color-slider');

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
            slab-color-slider {
              display: block;
              inline-size: 200px;
              margin: 20px;
            }
            slab-color-slider::part(track) {
              block-size: 10px;
            }
          </style>
          <slab-color-slider
            label="Label"
            value="#ff0000"
          ></slab-color-slider>`,
    );

    const host = page.locator('slab-color-slider');
    const target = page.locator('[data-test="track"]');
    const box = await target.boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    await page.mouse.move(x + 20, y + 5);
    await page.mouse.down();

    const value = await host.evaluate((element: ColorSlider) => element.value);

    await secondFinger(target, x + 180, y + 5);
    await expect(host).toHaveJSProperty('value', value);

    await expect(host).toDispatchEvents(async () => {
      await page.mouse.move(x + 100, y + 5);
      await page.mouse.up();
    }, [{ type: 'input' }, { type: 'change' }]);

    await expect(host).not.toHaveJSProperty('value', value);
  },
);
