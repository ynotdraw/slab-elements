import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'makes a clicked cell the one Tab comes back to',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
            <slab-table-body>
              <slab-table-row>
                <slab-table-cell>Driveway</slab-table-cell>
                <slab-table-cell>12</slab-table-cell>
              </slab-table-row>
            </slab-table-body>
          </slab-data-grid>

          <button type="button">After</button>`,
    );

    await page.getByRole('gridcell', { name: '12' }).click();
    await expect(page.getByRole('gridcell', { name: '12' })).toBeFocused();

    await page.getByRole('button', { name: 'After' }).focus();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('gridcell', { name: '12' })).toBeFocused();

    await expect(
      page.getByRole('gridcell', { name: 'Driveway' }),
    ).toHaveAttribute('tabindex', '-1');
  },
);

test(
  'focuses the control of a clicked cell whose only stop is that control',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-table-row::part(selection-cell) {
              padding: 2rem;
            }
          </style>

          <slab-data-grid aria-label="Pours" selectable>
            <slab-table-body>
              <slab-table-row>
                <slab-table-cell row-header>Driveway</slab-table-cell>
              </slab-table-row>
            </slab-table-body>
          </slab-data-grid>`,
    );

    // Its padding, around the check box.
    await page
      .locator('slab-table-row')
      .locator('[part~="selection-cell"]')
      .click({ position: { x: 4, y: 4 } });

    await expect(
      page.getByRole('checkbox', { name: 'Select Driveway' }),
    ).toBeFocused();

    await expect(
      page.getByRole('checkbox', { name: 'Select Driveway' }),
    ).toHaveJSProperty('checked', false);
  },
);

test(
  'makes a clicked control the one Tab comes back to',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
            <slab-table-body>
              <slab-table-row>
                <slab-table-cell>Driveway</slab-table-cell>
                <slab-table-cell>
                  <input aria-label="Yards" />
                  <input aria-label="Mix" />
                </slab-table-cell>
              </slab-table-row>
            </slab-table-body>
          </slab-data-grid>

          <button type="button">After</button>`,
    );

    // Text fields, since Safari doesn't focus a clicked button.
    await page.getByRole('textbox', { name: 'Mix' }).click();
    await page.getByRole('textbox', { name: 'Mix' }).blur();
    await page.getByRole('button', { name: 'After' }).focus();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('textbox', { name: 'Mix' })).toBeFocused();
  },
);

test(
  "expands and collapses a row with its toggle button, which isn't a Tab stop",
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Files">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Documents</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="2">
              <slab-table-cell row-header>Taxes.pdf</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    const row = page.locator('slab-table-row').first();
    const toggle = row.locator('[part~="toggle"]');

    await expect(toggle).toHaveAttribute('tabindex', '-1');

    await toggle.click();
    await expect(row).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('Taxes.pdf')).toBeVisible();

    await toggle.click();
    await expect(row).toHaveAttribute('aria-expanded', 'false');
  },
);
