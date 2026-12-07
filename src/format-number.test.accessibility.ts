import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<p>
        Total
        <slab-format-number
          .formatOptions=${{ style: 'currency', currency: 'USD' } as const}
          lang="en-US"
          value="1234.5"
        ></slab-format-number>
      </p>`,
  );

  await expect(page).toBeAccessible('slab-format-number');
});

test(
  'reads as its text',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<p>
          Total
          <slab-format-number
            .formatOptions=${{ style: 'currency', currency: 'USD' } as const}
            lang="en-US"
            value="1234.5"
          ></slab-format-number>
        </p>`,
    );

    await expect(page.locator('p')).toMatchAriaSnapshot(`
    - paragraph: Total $1,234.50
  `);
  },
);
