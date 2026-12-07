import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<p>
        Size
        <slab-format-bytes lang="en-US" value="1500000"></slab-format-bytes>
      </p>`,
  );

  await expect(page).toBeAccessible('slab-format-bytes');
});

test(
  'reads as its text',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<p>
          Size
          <slab-format-bytes
            lang="en-US"
            unit-display="long"
            value="1500000"
          ></slab-format-bytes>
        </p>`,
    );

    await expect(page.locator('p')).toMatchAriaSnapshot(`
    - paragraph: Size 1.5 megabytes
  `);
  },
);
