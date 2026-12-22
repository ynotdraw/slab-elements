import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'moves the Options clicked in a Listbox',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
            <slab-option value="olives">Olives</slab-option>
            <slab-option value="peppers">Peppers</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple></slab-listbox>
        </slab-transfer-list>`,
    );

    const host = page.locator('slab-transfer-list');

    await page.getByRole('option', { name: 'Basil' }).click();
    await page.getByRole('option', { name: 'Peppers' }).click();

    await expect(host).toDispatchEvents(async () => {
      await page.getByRole('button', { name: 'Add', exact: true }).click();
    }, [
      { type: 'input', bubbles: true, cancelable: false, composed: true },
      { type: 'change', bubbles: true, cancelable: false, composed: true },
    ]);

    await expect(host).toHaveJSProperty('values', ['basil', 'peppers']);
  },
);

test(
  'moves an Option that is double-clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
            <slab-option value="olives" disabled>Olives</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple></slab-listbox>
          <span slot="description">Double-click to move one.</span>
        </slab-transfer-list>`,
    );

    const host = page.locator('slab-transfer-list');

    await page.getByRole('option', { name: 'Basil' }).dblclick();
    await expect(host).toHaveJSProperty('values', ['basil']);

    await expect(
      page.getByRole('option', { name: 'Basil', selected: true }),
    ).toHaveCount(0);

    await page.getByRole('option', { name: 'Basil' }).dblclick();
    await expect(host).toHaveJSProperty('values', []);

    await expect(host).not.toDispatchEvents(async () => {
      await page.getByRole('option', { name: 'Olives' }).dblclick({
        // eslint-disable-next-line playwright/no-force-option
        force: true,
      });

      await page.getByText('Double-click to move one.').dblclick();
    }, [{ type: 'change' }]);
  },
);
