import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'is a group named by its `label`, focusable from code but not tabbable',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-wizard-panel label="One">One</slab-wizard-panel>
          <slab-wizard-panel label="Two" tabindex="0">Two</slab-wizard-panel>`,
    );

    const panels = page.locator('slab-wizard-panel');

    await expect(panels.nth(0)).toHaveAttribute('role', 'group');
    await expect(panels.nth(0)).toHaveAttribute('aria-label', 'One');
    await expect(panels.nth(0)).toHaveAttribute('tabindex', '-1');
    await expect(panels.nth(1)).toHaveAttribute('tabindex', '0');

    await setAttribute(panels.nth(0), 'label', 'Uno');
    await expect(panels.nth(0)).toHaveAttribute('aria-label', 'Uno');
  },
);

test(
  'stays hidden while `hidden`, whatever `display` it’s given',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-wizard-panel {
              display: grid;
            }
          </style>
          <slab-wizard-panel label="One" hidden>One</slab-wizard-panel>`,
    );

    await expect(page.locator('slab-wizard-panel')).toBeHidden();
  },
);

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-wizard-panel>One</slab-wizard-panel>`),
    ).rejects.toThrow();
  },
);

test('is extensible', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () => html`<slab-wizard-panel label="One">One</slab-wizard-panel>`,
  );

  await expect(page.locator('slab-wizard-panel')).toBeExtensible();
});
