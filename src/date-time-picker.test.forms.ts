import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'submits the day and time picked, and its time zone',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-date-time-picker
            label="Label"
            name="name"
            time-zone="America/Chicago"
            time-zone-name="zone"
            value="2026-09-28T09:30"
          ></slab-date-time-picker>
        </form>
      `,
    );

    await page.locator('[data-test="button"]').click();
    await page.locator('[data-date="2026-09-15"]').click();
    await page.locator('[data-test="time"]').fill('16:05');

    await expect(page.locator('form')).toHaveFormData(
      'name',
      '2026-09-15T16:05',
    );

    await expect(page.locator('form')).toHaveFormData(
      'zone',
      'America/Chicago',
    );
  },
);

test(
  'goes back to its default value when its form is reset after a pick',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-date-time-picker
            label="Label"
            name="name"
            value="2026-09-28T09:30"
          ></slab-date-time-picker>
        </form>
      `,
    );

    await page.locator('[data-test="button"]').click();
    await page.locator('[data-date="2026-09-15"]').click();
    await page.locator('[data-test="time"]').fill('16:05');

    await callMethod(page.locator('form'), 'reset');

    await expect(page.locator('slab-date-time-picker')).toHaveJSProperty(
      'value',
      '2026-09-28T09:30',
    );

    await expect(page.locator('[data-test="time"]')).toHaveValue('09:30');

    await expect(page.locator('form')).toHaveFormData(
      'name',
      '2026-09-28T09:30',
    );
  },
);

test(
  'is valid once a required one has a day picked',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-date-time-picker label="Label" required></slab-date-time-picker>
        </form>
      `,
    );

    const host = page.locator('slab-date-time-picker');

    expect(await host.evaluate((element) => element.matches(':invalid'))).toBe(
      true,
    );

    await page.locator('[data-test="button"]').click();
    await page.locator('[tabindex="0"][data-date]').click();

    expect(await host.evaluate((element) => element.matches(':invalid'))).toBe(
      false,
    );
  },
);

test(
  'is a `rangeUnderflow` for a time picked before `min` on its day',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-picker
          label="Label"
          min="2026-09-15T08:00"
          value="2026-09-20T07:00"
        ></slab-date-time-picker>`,
    );

    const host = page.locator('slab-date-time-picker');

    await page.locator('[data-test="button"]').click();
    await page.locator('[data-date="2026-09-15"]').click();

    await expect(host).toHaveJSProperty('value', '2026-09-15T07:00');
    await expect(host).toHaveJSProperty('validity.rangeUnderflow', true);

    await page.locator('[data-test="time"]').fill('08:30');
    await expect(host).toHaveJSProperty('validity.valid', true);
  },
);

test(
  'disables its button along with its input when its fieldset is disabled',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <fieldset>
            <slab-date-time-picker
              label="Label"
              name="name"
            ></slab-date-time-picker>
          </fieldset>
        </form>
      `,
    );

    // The browser calls `formDisabledCallback()` for us.
    await setProperty(page.locator('fieldset'), 'disabled', true);

    await expect(page.locator('[data-test="input"]')).toBeDisabled();
    await expect(page.locator('[data-test="button"]')).toBeDisabled();

    await setProperty(page.locator('fieldset'), 'disabled', false);

    await expect(page.locator('[data-test="button"]')).toBeEnabled();
  },
);
