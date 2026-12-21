import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'scrolls to the newest message when its button is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-message-log label="Label" style="block-size: 100px">
          <p style="block-size: 300px">One</p>
          <p>Two</p>
        </slab-message-log>`,
    );

    const log = page.getByRole('log');

    await expect
      .poll(() =>
        page
          .getByRole('log')
          .evaluate(
            (element) =>
              element.scrollHeight - element.scrollTop - element.clientHeight,
          ),
      )
      .toBeLessThan(1);

    await log.hover();
    await page.mouse.wheel(0, -1000);

    await expect(page.getByRole('button')).toBeVisible();

    await page.getByRole('button').click();

    await expect(page.getByRole('button')).toHaveCount(0);
    await expect(log).toBeFocused();

    await expect
      .poll(() =>
        log.evaluate(
          (element) =>
            element.scrollHeight - element.scrollTop - element.clientHeight,
        ),
      )
      .toBeLessThanOrEqual(2);
  },
);
