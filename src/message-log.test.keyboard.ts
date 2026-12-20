import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'can be scrolled back, and back to the newest message',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-message-log label="Label" style="block-size: 100px">
          <p style="block-size: 300px">One</p>
          <p>Two</p>
        </slab-message-log>`,
    );

    const host = page.locator('slab-message-log');
    const log = page.getByRole('log');

    await page.keyboard.press('Tab');
    await expect(log).toBeFocused();

    await page.keyboard.press('Home');

    // Chromium scrolls there smoothly, so it's waited for.
    await expect
      .poll(() => log.evaluate((element) => element.scrollTop))
      .toBe(0);

    await expect(page.getByRole('button')).toBeVisible();

    await expect
      .poll(() => host.evaluate((element) => element.matches(':state(at-end)')))
      .toBe(false);

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button')).toBeFocused();

    await page.keyboard.press('Enter');

    await expect(page.getByRole('button')).toHaveCount(0);
    await expect(log).toBeFocused();

    await expect
      .poll(() => host.evaluate((element) => element.matches(':state(at-end)')))
      .toBe(true);
  },
);
