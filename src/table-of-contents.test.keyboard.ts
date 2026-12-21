import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'marks the link that was followed',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents
            style="position: fixed; inset: 0 0 auto auto"
          >
            <a href="#one">One</a>
            <a href="#two">Two</a>
          </slab-table-of-contents>

          <h2 id="one">One</h2>
          <p style="block-size: 2000px">…</p>
          <h2 id="two">Two</h2>
          <p style="block-size: 2000px">…</p>`,
    );

    const two = page.getByRole('link', { name: 'Two' });

    // Focused rather than tabbed to, since Safari's Tab skips links.
    await two.focus();
    await page.keyboard.press('Enter');

    await expect(two).toHaveAttribute('aria-current', 'true');

    await expect(page.getByRole('link', { name: 'One' })).not.toHaveAttribute(
      'aria-current',
    );
  },
);
