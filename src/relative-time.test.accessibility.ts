import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await page.clock.setFixedTime(new Date('2026-12-07T12:00:00Z'));

  await render(
    () =>
      html`<p>
        Poured
        <slab-relative-time
          datetime="2026-12-07T11:57:00Z"
          lang="en-US"
        ></slab-relative-time>
      </p>`,
  );

  await expect(page).toBeAccessible('slab-relative-time');
});

test(
  'reads as its text',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await page.clock.setFixedTime(new Date('2026-12-07T12:00:00Z'));

    await render(
      () =>
        html`<p>
          Poured
          <slab-relative-time
            datetime="2026-12-07T11:57:00Z"
            lang="en-US"
          ></slab-relative-time>
        </p>`,
    );

    await expect(page.locator('p')).toMatchAriaSnapshot(`
    - paragraph:
      - text: Poured
      - time: 3 minutes ago
  `);
  },
);
