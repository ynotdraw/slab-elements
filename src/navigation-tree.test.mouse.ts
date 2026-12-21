import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'expands and collapses an item when the button beside its link is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item href="#">
            Components
            <slab-navigation-tree-item href="#"
              >Button</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    const host = page.locator('slab-navigation-tree-item').first();
    const button = page.getByRole('button', { name: 'Components' });

    await expect(host).toDispatchEvents(
      () => button.click(),
      [{ type: 'toggle', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(page.getByRole('link', { name: 'Button' })).toBeVisible();

    await button.click();

    await expect(host).toHaveJSProperty('expanded', false);
    await expect(page.getByRole('link', { name: 'Button' })).toBeHidden();
  },
);

test(
  'expands and collapses an item without a link when its label is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item>
            Guides
            <slab-navigation-tree-item href="#"
              >Forms</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    // The label is in the button.
    const button = page.getByRole('button', { name: 'Guides' });

    await button.click();
    await expect(page.getByRole('link', { name: 'Forms' })).toBeVisible();

    await button.click();
    await expect(page.getByRole('link', { name: 'Forms' })).toBeHidden();
  },
);

test(
  'follows its link, rather than expanding, when its link is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item href="#components">
            Components
            <slab-navigation-tree-item href="#button"
              >Button</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    await page.getByRole('link', { name: 'Components' }).click();

    await expect(page).toHaveURL(/#components$/);

    await expect(
      page.locator('slab-navigation-tree-item').first(),
    ).toHaveJSProperty('expanded', false);
  },
);
