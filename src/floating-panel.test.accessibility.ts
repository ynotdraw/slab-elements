import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-floating-panel label="Label" open>
        Content

        <form method="dialog">
          <button>Close</button>
        </form>
      </slab-floating-panel>`,
  );

  await expect(page).toBeAccessible('slab-floating-panel');

  await expect(page.locator('slab-floating-panel')).toMatchAriaSnapshot(`
    - dialog "Label":
      - text: Label
      - button "Move"
      - text: Content
      - button "Close"
      - button "Resize"
  `);
});

test(
  'describes its handles',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-floating-panel label="Label" open>
          Content
        </slab-floating-panel>`,
    );

    const description =
      'Press the arrow keys to move or resize it, and hold Shift to go further.';

    await expect(
      page.getByRole('button', { name: 'Move' }),
    ).toHaveAccessibleDescription(description);

    await expect(
      page.getByRole('button', { name: 'Resize' }),
    ).toHaveAccessibleDescription(description);
  },
);

test(
  'takes its handles’ names, their icons and its instructions',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-floating-panel
          instructions-label="Arrows"
          label="Label"
          move-label="Drag"
          open
          resize-label="Size"
        >
          Content
          <svg slot="move-icon" aria-hidden="true"></svg>
          <svg slot="resize-icon" aria-hidden="true"></svg>
        </slab-floating-panel>`,
    );

    await expect(
      page.getByRole('button', { name: 'Drag', exact: true }),
    ).toHaveAccessibleDescription('Arrows');

    await expect(
      page.getByRole('button', { name: 'Size', exact: true }),
    ).toHaveAccessibleDescription('Arrows');
  },
);
