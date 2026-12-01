import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'opens its picker on Alt+ArrowDown in its input',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-picker
          label="Label"
          value="2026-09-28T09:30"
        ></slab-date-time-picker>`,
    );

    await page.locator('[data-test="input"]').press('Alt+ArrowDown');

    await expect(page.locator('[data-test="popover"]')).toBeVisible();
    await expect(page.locator('[data-date="2026-09-28"]')).toBeFocused();
  },
);

test(
  'leaves ArrowDown without Alt to its input',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-time-picker label="Label"></slab-date-time-picker>`,
    );

    await page.locator('[data-test="input"]').press('ArrowDown');

    await expect(page.locator('[data-test="popover"]')).toBeHidden();
  },
);

test(
  'opens its picker on Enter on its button, and picks a day and a time with the keyboard',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-picker
          label="Label"
          value="2026-09-28T09:30"
        ></slab-date-time-picker>`,
    );

    const host = page.locator('slab-date-time-picker');

    await page.locator('[data-test="button"]').press('Enter');
    await expect(page.locator('[data-date="2026-09-28"]')).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-date="2026-09-29"]')).toBeFocused();

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('value', '2026-09-29T09:30');
    await expect(page.locator('[data-test="popover"]')).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(page.locator('[data-test="time"]')).toBeFocused();

    await page.locator('[data-test="time"]').fill('14:45');
    await expect(host).toHaveJSProperty('value', '2026-09-29T14:45');

    await page.keyboard.press('Escape');

    await expect(page.locator('[data-test="popover"]')).toBeHidden();
    await expect(page.locator('[data-test="button"]')).toBeFocused();
  },
);

test(
  'closes its picker on Escape without picking, and focuses its button',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-picker
          label="Label"
          value="2026-09-28T09:30"
        ></slab-date-time-picker>`,
    );

    await page.locator('[data-test="button"]').press('Enter');
    await expect(page.locator('[data-date="2026-09-28"]')).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');

    await expect(page.locator('[data-test="popover"]')).toBeHidden();
    await expect(page.locator('[data-test="button"]')).toBeFocused();

    await expect(page.locator('slab-date-time-picker')).toHaveJSProperty(
      'value',
      '2026-09-28T09:30',
    );
  },
);

test(
  'submits its form on Enter in its input',
  { tag: '@keyboard' },
  async ({ addEventListener, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-date-time-picker label="Label"></slab-date-time-picker>
        </form>
      `,
    );

    const form = page.locator('form');

    // Otherwise the form navigates and takes the page with it.
    await addEventListener(form, 'submit', { preventDefault: true });

    await expect(form).toDispatchEvents(
      () => page.locator('[data-test="input"]').press('Enter'),
      [{ type: 'submit' }],
    );
  },
);
