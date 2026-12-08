import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'lets Tab reach each button',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button>Before</button>
          <slab-button-group label="Label">
            <button>One</button>
            <button disabled>Two</button>
            <button>Three</button>
          </slab-button-group>`,
    );

    await page.getByRole('button', { name: 'Before' }).focus();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'One' })).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Three' })).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: 'One' })).toBeFocused();
  },
);

test(
  'leaves the arrow keys alone',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-button-group label="Label">
          <button>One</button>
          <button>Two</button>
        </slab-button-group>`,
    );

    await page.getByRole('button', { name: 'One' }).focus();
    await page.keyboard.press('ArrowRight');

    await expect(page.getByRole('button', { name: 'One' })).toBeFocused();
  },
);

test(
  "opens a split button's Menu from its arrow",
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-button-group label="Save">
          <button>Save</button>

          <slab-menu align="end" label="More ways to save">
            <button aria-label="More ways to save" slot="anchor">▾</button>
            <slab-menu-item>Save as draft</slab-menu-item>
            <slab-menu-item>Save and close</slab-menu-item>
          </slab-menu>
        </slab-button-group>`,
    );

    await page.getByRole('button', { name: 'Save', exact: true }).focus();
    await page.keyboard.press('Tab');

    const arrow = page.getByRole('button', { name: 'More ways to save' });

    await expect(arrow).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu')).toBeVisible();
    await expect(arrow).toHaveAttribute('aria-expanded', 'true');

    await expect(
      // Not by role, since it's hidden once the menu closes.
      page.locator('slab-menu-item', { hasText: 'Save and close' }),
    ).toDispatchEvents(async () => {
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
    }, [{ type: 'click' }]);

    await expect(page.getByRole('menu')).toBeHidden();
  },
);
