import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'moves to the next panel when Enter is pressed in a field, and submits on the last',
  { tag: '@keyboard' },
  async ({ addEventListener, render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-wizard>
            <slab-wizard-panel label="One">
              <slab-text-field label="Name" required></slab-text-field>
            </slab-wizard-panel>
            <slab-wizard-panel label="Two">
              <slab-text-field label="Email" required></slab-text-field>
            </slab-wizard-panel>
          </slab-wizard>
        </form>`,
    );

    const host = page.locator('slab-wizard');
    const form = page.locator('form');

    await addEventListener(form, 'submit', { preventDefault: true });
    await page.getByRole('textbox', { name: 'Name' }).focus();

    // The Email field in the hidden panel doesn't stop it.
    await expect(form).not.toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [{ type: 'submit' }],
    );

    await expect(host).toHaveJSProperty('step', 1);
    await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused();

    await page.keyboard.type('Ada');

    await page.keyboard.press('Enter');
    await expect(host).toHaveJSProperty('step', 2);
    await expect(page.getByRole('group', { name: 'Two' })).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('textbox', { name: 'Email' })).toBeFocused();
    await page.keyboard.type('ada@example.com');

    await expect(form).toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [{ type: 'submit', defaultPrevented: true }],
    );
  },
);

test(
  'moves with Back and Next from the keyboard',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-wizard>
          <slab-wizard-panel label="One">
            <input aria-label="Name" />
          </slab-wizard-panel>
          <slab-wizard-panel label="Two">Two</slab-wizard-panel>
        </slab-wizard>`,
    );

    const host = page.locator('slab-wizard');

    await page.getByRole('textbox', { name: 'Name' }).focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Back' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(host).toHaveJSProperty('step', 2);
    await expect(page.getByRole('group', { name: 'Two' })).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Back' })).toBeFocused();
    await page.keyboard.press('Space');
    await expect(host).toHaveJSProperty('step', 1);
    await expect(page.getByRole('group', { name: 'One' })).toBeFocused();
  },
);
