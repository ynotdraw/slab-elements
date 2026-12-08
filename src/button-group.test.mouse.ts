import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  "runs a split button's main action and its others",
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-button-group label="Save">
          <button>Save</button>

          <slab-menu align="end" label="More ways to save">
            <button aria-label="More ways to save" slot="anchor">▾</button>
            <slab-menu-item>Save as draft</slab-menu-item>
          </slab-menu>
        </slab-button-group>`,
    );

    const save = page.getByRole('button', { name: 'Save', exact: true });

    await expect(save).toDispatchEvents(async () => {
      await save.click();
    }, [{ type: 'click' }]);

    await expect(page.getByRole('menu')).toBeHidden();

    await page.getByRole('button', { name: 'More ways to save' }).click();

    // Not by role, since it's hidden once the menu closes.
    const item = page.locator('slab-menu-item', { hasText: 'Save as draft' });

    await expect(item).toDispatchEvents(async () => {
      await item.click();
    }, [{ type: 'click' }]);

    await expect(page.getByRole('menu')).toBeHidden();
  },
);
