import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'marks the link that was followed',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents
            style="position: fixed; inset: 0 0 auto auto"
          >
            <a href="#one">One</a>
            <a href="#two">Two</a>
            <a href="#three">Three</a>
          </slab-table-of-contents>

          <h2 id="one">One</h2>
          <p style="block-size: 2000px">…</p>
          <h2 id="two">Two</h2>
          <p style="block-size: 2000px">…</p>
          <h2 id="three">Three</h2>
          <p>…</p>`,
    );

    const host = page.locator('slab-table-of-contents');
    const two = page.getByRole('link', { name: 'Two' });
    const three = page.getByRole('link', { name: 'Three' });

    await expect(host).toDispatchEvents(
      () => two.click(),
      [
        {
          type: 'currentchange',
          bubbles: true,
          cancelable: false,
          composed: true,
        },
      ],
    );

    await expect(two).toHaveAttribute('aria-current', 'true');

    await test.step('a short last section', async () => {
      await three.click();
      await expect(three).toHaveAttribute('aria-current', 'true');
      await expect(two).not.toHaveAttribute('aria-current');
    });

    await test.step('back to the section before it', async () => {
      // Scrolled to the end already, so following it scrolls nowhere and the
      // URL says which it is.
      await page.evaluate(() => {
        window.scrollTo(0, document.documentElement.scrollHeight);
      });

      await two.click();
      await expect(two).toHaveAttribute('aria-current', 'true');
    });
  },
);
