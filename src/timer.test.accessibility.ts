import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<p>
        Mixing
        <slab-timer countdown duration="90" lang="en-US"></slab-timer>
      </p>`,
  );

  await expect(page).toBeAccessible('slab-timer');
});

test(
  'is a timer that reads as its text',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<p>
          Mixing
          <slab-timer countdown duration="90" lang="en-US"></slab-timer>
        </p>`,
    );

    await expect(page.locator('p')).toMatchAriaSnapshot(`
    - paragraph:
      - text: Mixing
      - timer: 01:30
  `);
  },
);
