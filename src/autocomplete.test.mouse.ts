import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'selects an option when it is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label">
          <slab-option value="one">One</slab-option>
          <slab-option value="two"><span>Two</span></slab-option>
        </slab-autocomplete>`,
    );

    const host = page.locator('slab-autocomplete');

    await expect(host).toDispatchEvents(
      () => page.locator('slab-option span').click(),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('value', 'two');
    await expect(host).toHaveJSProperty('activeOption.textContent', 'Two');
  },
);

test(
  'moves focus to its input, and keeps it there, when an option is pressed',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label">
          <slab-option>One</slab-option>
        </slab-autocomplete>`,
    );

    await page.locator('slab-option').hover();
    await page.mouse.down();

    await expect(page.getByRole('combobox')).toBeFocused();

    await page.mouse.up();

    await expect(page.getByRole('combobox')).toBeFocused();
  },
);

test(
  'focuses its input when its label is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label">
          <slab-option>One</slab-option>
        </slab-autocomplete>`,
    );

    await page.getByText('Label').click();

    await expect(page.getByRole('combobox')).toBeFocused();
  },
);

test(
  'does nothing when a disabled option is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label">
          <slab-option>One</slab-option>
          <slab-option disabled>Two</slab-option>
        </slab-autocomplete>`,
    );

    await page.locator('slab-option').nth(1).click({ force: true });

    await expect(page.locator('slab-autocomplete')).toHaveJSProperty(
      'value',
      '',
    );
  },
);

test(
  'puts a dragged Option back on Escape',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label" reorderable>
          <slab-option>One</slab-option>
          <slab-option>Two</slab-option>
          <slab-option>Three</slab-option>
        </slab-autocomplete>`,
    );

    const options = page.locator('slab-option');

    await options.nth(0).hover();
    await page.mouse.down();
    await options.nth(2).hover();
    await page.keyboard.press('Escape');
    await page.mouse.up();

    await expect(options).toHaveText(['One', 'Two', 'Three']);
  },
);
