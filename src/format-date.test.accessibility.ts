import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<p>
        Poured
        <slab-format-date
          datetime="2026-12-07"
          .formatOptions=${{ dateStyle: 'long' } as const}
          lang="en-US"
        ></slab-format-date>
      </p>`,
  );

  await expect(page).toBeAccessible('slab-format-date');
});

test(
  'reads as its text',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<p>
          Poured
          <slab-format-date
            datetime="2026-12-07"
            .formatOptions=${{ dateStyle: 'long' } as const}
            lang="en-US"
          ></slab-format-date>
        </p>`,
    );

    await expect(page.locator('p')).toMatchAriaSnapshot(`
    - paragraph:
      - text: Poured
      - time: December 7, 2026
  `);
  },
);
