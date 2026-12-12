import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () => html`<slab-qr-code value="https://slab-elements.dev"></slab-qr-code>`,
  );

  await expect(page).toBeAccessible('slab-qr-code');
});

test(
  'is an image named for its value',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div>
          <slab-qr-code value="https://slab-elements.dev"></slab-qr-code>
        </div>`,
    );

    await expect(page.locator('div')).toMatchAriaSnapshot(`
    - 'img "QR code: https://slab-elements.dev"'
  `);
  },
);

test(
  'is an image named by its `label`',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div>
          <slab-qr-code
            label="Slab's docs"
            value="https://slab-elements.dev"
          ></slab-qr-code>
        </div>`,
    );

    await expect(page.locator('div')).toMatchAriaSnapshot(`
    - img "Slab's docs"
  `);
  },
);
