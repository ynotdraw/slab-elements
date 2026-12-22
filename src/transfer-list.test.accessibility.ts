import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-transfer-list label="Toppings">
        <slab-listbox label="Available" slot="source" multiple>
          <slab-option value="basil">Basil</slab-option>
          <slab-option value="olives">Olives</slab-option>
        </slab-listbox>

        <slab-listbox label="Chosen" slot="target" multiple>
          <slab-option value="cheese">Cheese</slab-option>
        </slab-listbox>

        <span slot="description">Pick up to five.</span>
      </slab-transfer-list>`,
  );

  await expect(page).toBeAccessible('slab-transfer-list');

  await expect(page.locator('slab-transfer-list')).toMatchAriaSnapshot(`
    - text: Toppings
    - group "Toppings":
      - text: Available
      - listbox "Available":
        - option "Basil" [selected=false]
        - option "Olives" [selected=false]
      - button "Add" [disabled]
      - button "Add all"
      - button "Remove" [disabled]
      - button "Remove all"
      - text: Chosen
      - listbox "Chosen":
        - option "Cheese" [selected=false]
    - text: Pick up to five.
  `);
});

test(
  'is accessible with an empty Listbox',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple></slab-listbox>
        </slab-transfer-list>`,
    );

    await expect(page).toBeAccessible('slab-transfer-list');
  },
);

test(
  'is described by its description',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple></slab-listbox>
          <span slot="description">Pick up to five.</span>
        </slab-transfer-list>`,
    );

    await expect(
      page.getByRole('group', { name: 'Toppings' }),
    ).toHaveAccessibleDescription('Pick up to five.');
  },
);

test('hide-label', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-transfer-list label="Toppings" hide-label>
        <slab-listbox label="Available" slot="source" multiple>
          <slab-option value="basil">Basil</slab-option>
        </slab-listbox>

        <slab-listbox label="Chosen" slot="target" multiple></slab-listbox>
      </slab-transfer-list>`,
  );

  await expect(page.getByRole('group', { name: 'Toppings' })).toBeVisible();

  const width = await page
    .locator('slab-transfer-list')
    .evaluate(
      (element) =>
        element.shadowRoot?.querySelector('[part="label"]')?.clientWidth,
    );

  expect(width).toBeLessThanOrEqual(1);
});
