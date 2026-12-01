import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-drop-zone label="Done">
        <slab-draggable label="Pour">Pour</slab-draggable>
      </slab-drop-zone>`,
  );

  await expect(page).toBeAccessible('slab-drop-zone');
});

test(
  'is a group named by its label',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-drop-zone label="Done">
          <p>Nothing yet</p>
        </slab-drop-zone>`,
    );

    await expect(page.locator('slab-drop-zone')).toMatchAriaSnapshot(`
      - group "Done":
        - paragraph: Nothing yet
    `);
  },
);
