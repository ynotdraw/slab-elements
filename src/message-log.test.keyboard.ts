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

    // At the end first, which it scrolls to once it's laid out, a moment
    // after it renders. Scrolling back before then wouldn't scroll at all.
    await expect
      .poll(() =>
        log.evaluate(
          (element) =>
            element.scrollHeight - element.scrollTop - element.clientHeight,
        ),
      )
      .toBeLessThan(1);

    await page.keyboard.press('Tab');
    await expect(log).toBeFocused();

    // Scrolled back as the user would with the arrow keys or Home. Not with
    // the keys themselves, which scroll it in some browsers' tests and not
    // others'.
    await log.evaluate((element) => {
      element.scrollTo(0, 0);
    });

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
