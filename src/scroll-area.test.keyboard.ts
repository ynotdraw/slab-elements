import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'can be focused and scrolled with the keyboard while it overflows',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-scroll-area label="Label" style="block-size: 100px">
          <div style="block-size: 400px">Content</div>
        </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');
    const viewport = page.getByRole('region', { name: 'Label' });

    await expect(viewport).toHaveAttribute('tabindex', '0');

    await page.keyboard.press('Tab');
    await expect(viewport).toBeFocused();

    await page.keyboard.press('End');
    await expect(host).toHaveJSProperty('scrollTop', 300);

    await page.keyboard.press('Home');
    await expect(host).toHaveJSProperty('scrollTop', 0);
  },
);

test(
  'is skipped by Tab while nothing overflows',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-scroll-area label="Label" style="block-size: 100px">
            <div style="block-size: 50px">Content</div>
          </slab-scroll-area>
          <button>Button</button>`,
    );

    await expect(page.getByRole('region')).not.toHaveAttribute('tabindex');

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button')).toBeFocused();
  },
);
