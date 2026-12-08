import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'selects a swatch when it is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-color-swatch-picker::part(swatches) {
              display: flex;
              gap: 10px;
            }

            slab-color-swatch-picker::part(swatch) {
              block-size: 20px;
              inline-size: 20px;
            }
          </style>
          <slab-color-swatch-picker
            label="Label"
            swatches="#ff0000 #00ff00"
          ></slab-color-swatch-picker>`,
    );

    const host = page.locator('slab-color-swatch-picker');
    const green = page.getByRole('option', { name: '#00ff00' });

    await expect(host).toDispatchEvents(
      () => green.click(),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('value', '#00ff00');
    await expect(green).toHaveAttribute('aria-selected', 'true');
    await expect(green).toBeFocused();

    // Again, when it's already the value.
    await expect(host).not.toDispatchEvents(
      () => green.click(),
      [{ type: 'change' }],
    );

    // Between the swatches, on the listbox itself.
    await expect(host).not.toDispatchEvents(
      () =>
        page.getByRole('listbox').evaluate((element: HTMLElement) => {
          element.click();
        }),
      [{ type: 'input' }],
    );
  },
);

test(
  'cannot be changed with the mouse when disabled',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-color-swatch-picker::part(swatch) {
              block-size: 20px;
              inline-size: 20px;
            }
          </style>
          <slab-color-swatch-picker
            label="Label"
            swatches="#00ff00"
            value="#ff0000"
            disabled
          ></slab-color-swatch-picker>`,
    );

    const host = page.locator('slab-color-swatch-picker');

    await expect(host).not.toDispatchEvents(
      () =>
        page.getByRole('option', { name: '#00ff00' }).click({ force: true }),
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
          <slab-color-swatch-picker
            id="control"
            label="Label"
            swatches="#ff0000"
          ></slab-color-swatch-picker>
        </label>

        <button type="button">Elsewhere</button>
      `,
    );

    const swatch = page.getByRole('option', { name: '#ff0000' });

    await page.getByText('For', { exact: true }).click();
    await expect(swatch).toBeFocused();

    await page.getByRole('button', { name: 'Elsewhere' }).focus();
    await expect(swatch).not.toBeFocused();

    await page.getByText('Around', { exact: true }).click();
    await expect(swatch).toBeFocused();
  },
);
