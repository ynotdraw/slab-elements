import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'opens its picker when its button is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-picker
          label="Label"
          value="2026-09-28T09:30"
        ></slab-date-time-picker>`,
    );

    await page.locator('[data-test="button"]').click();

    await expect(page.locator('[data-test="popover"]')).toBeVisible();

    await expect(page.locator('[data-test="button"]')).toHaveAttribute(
      'aria-expanded',
      'true',
    );

    // The selected day, and the value's time.
    await expect(page.locator('[data-date="2026-09-28"]')).toBeFocused();
    await expect(page.locator('[data-test="time"]')).toHaveValue('09:30');
  },
);

test(
  'closes its picker when its button is clicked again',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-time-picker label="Label"></slab-date-time-picker>`,
    );

    const button = page.locator('[data-test="button"]');

    await button.click();
    await expect(page.locator('[data-test="popover"]')).toBeVisible();

    await button.click();
    await expect(page.locator('[data-test="popover"]')).toBeHidden();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  },
);

test(
  'closes its picker on a click outside it, without picking',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-picker
          label="Label"
          value="2026-09-28T09:30"
        ></slab-date-time-picker>`,
    );

    await page.locator('[data-test="button"]').click();
    await expect(page.locator('[data-test="popover"]')).toBeVisible();

    await page.mouse.click(1, 1);

    await expect(page.locator('[data-test="popover"]')).toBeHidden();

    await expect(page.locator('slab-date-time-picker')).toHaveJSProperty(
      'value',
      '2026-09-28T09:30',
    );
  },
);

test(
  'takes the day clicked with its time, and stays open',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-picker
          label="Label"
          value="2026-09-28T09:30"
        ></slab-date-time-picker>`,
    );

    const host = page.locator('slab-date-time-picker');

    await page.locator('[data-test="button"]').click();

    await expect(host).toDispatchEvents(
      () => page.locator('[data-date="2026-09-15"]').click(),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('value', '2026-09-15T09:30');

    await expect(page.locator('[data-test="input"]')).toHaveValue(
      '2026-09-15T09:30',
    );

    await expect(page.locator('[data-test="popover"]')).toBeVisible();
  },
);

test(
  'takes midnight for a day clicked while it has no value or time',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-picker
          label="Label"
          min="2026-09-01T00:00"
          max="2026-09-30T23:59"
        ></slab-date-time-picker>`,
    );

    await page.locator('[data-test="button"]').click();
    await page.locator('[data-date="2026-09-15"]').click();

    await expect(page.locator('slab-date-time-picker')).toHaveJSProperty(
      'value',
      '2026-09-15T00:00',
    );

    await expect(page.locator('[data-test="time"]')).toHaveValue('00:00');
  },
);
