import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'stays hidden when given a `display`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tour-step hidden style="display: block"
          >Step</slab-tour-step
        >`,
    );

    await expect(page.locator('slab-tour-step')).toBeHidden();
  },
);
