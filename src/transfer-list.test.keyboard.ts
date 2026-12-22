import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'moves the selected Options with Add, and keeps focus on it',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
            <slab-option value="olives">Olives</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple></slab-listbox>
        </slab-transfer-list>`,
    );

    const host = page.locator('slab-transfer-list');
    const add = page.getByRole('button', { name: 'Add', exact: true });

    await page.keyboard.press('Tab');

    await expect(
      page.getByRole('listbox', { name: 'Available' }),
    ).toBeFocused();

    await page.keyboard.press('Space');
    await page.keyboard.press('Tab');
    await expect(add).toBeFocused();

    await page.keyboard.press('Enter');

    await expect(host).toHaveJSProperty('values', ['basil']);
    await expect(add).toBeFocused();
    await expect(add).toHaveAttribute('aria-disabled', 'true');
  },
);

test(
  'moves them all with Add all and Remove all',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
            <slab-option value="olives">Olives</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple></slab-listbox>
        </slab-transfer-list>`,
    );

    const host = page.locator('slab-transfer-list');

    await page.getByRole('button', { name: 'Add all' }).focus();
    await page.keyboard.press('Space');
    await expect(host).toHaveJSProperty('values', ['basil', 'olives']);

    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');

    await expect(
      page.getByRole('button', { name: 'Remove all' }),
    ).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(host).toHaveJSProperty('values', []);
  },
);
