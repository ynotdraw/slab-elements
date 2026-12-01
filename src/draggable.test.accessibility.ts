import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-draggable label="Pour">
        <span slot="handle">⠿</span>
        Pour
      </slab-draggable>`,
  );

  await expect(page).toBeAccessible('slab-draggable');
});

test(
  'is accessible while it is picked up',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour">Pour</slab-draggable>
          <slab-drop-zone label="Done"></slab-drop-zone>`,
    );

    await page.getByRole('button', { name: 'Drag Pour' }).focus();
    await page.keyboard.press('Space');

    await expect(page).toBeAccessible('slab-draggable');
  },
);

test(
  'has a handle and its content',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-draggable label="Pour">Pour</slab-draggable>`,
    );

    await expect(page.locator('slab-draggable')).toMatchAriaSnapshot(`
      - button "Drag Pour" [pressed=false]
      - text: Pour
    `);
  },
);

test(
  'describes its handle with its instructions',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-draggable label="Pour">Pour</slab-draggable>`,
    );

    const handle = page.getByRole('button', { name: 'Drag Pour' });

    await expect(handle).toHaveAccessibleDescription(
      'Press Space to pick it up. Then use the arrow keys to choose where it goes, Space to drop it, and Escape to cancel.',
    );

    await page
      .locator('slab-draggable')
      .evaluate((element) =>
        element.setAttribute('instructions-label', 'Instructions'),
      );

    await expect(handle).toHaveAccessibleDescription('Instructions');
  },
);

test(
  'names its handle with `handle-label`',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-draggable label="Pour" handle-label="Move Pour">
          Pour
        </slab-draggable>`,
    );

    await expect(page.getByRole('button', { name: 'Move Pour' })).toBeVisible();
  },
);

test(
  'disables its handle while it is disabled',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-draggable label="Pour" disabled>Pour</slab-draggable>`,
    );

    await expect(
      page.getByRole('button', { name: 'Drag Pour' }),
    ).toBeDisabled();
  },
);
