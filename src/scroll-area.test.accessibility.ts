import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-scroll-area label="Label" style="block-size: 100px">
        <p style="block-size: 400px">Content</p>
      </slab-scroll-area>`,
  );

  await expect(page.locator('[part~="scrollbar"]').first()).not.toHaveCSS(
    'display',
    'none',
  );

  await expect(page).toBeAccessible('slab-scroll-area');
});

test(
  'is accessible when nothing overflows',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-scroll-area label="Label">
          <p>Content</p>
        </slab-scroll-area>`,
    );

    await expect(page).toBeAccessible('slab-scroll-area');
  },
);

test(
  'is a region named by `label`, with its scrollbars hidden from screenreaders',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-scroll-area
          label="Label"
          style="block-size: 100px; inline-size: 100px"
        >
          <p style="block-size: 400px; inline-size: 400px">Content</p>
        </slab-scroll-area>`,
    );

    await expect(page.locator('[part~="corner"]')).not.toHaveCSS(
      'display',
      'none',
    );

    await expect(page.locator('slab-scroll-area')).toMatchAriaSnapshot(`
      - region "Label":
        - paragraph: Content
    `);

    for (const part of await page.locator('[part~="scrollbar"]').all()) {
      await expect(part).toHaveAttribute('aria-hidden', 'true');
    }
  },
);
