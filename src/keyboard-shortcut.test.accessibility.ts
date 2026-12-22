import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<button type="button">
          Save
          <slab-keyboard-shortcut keys="Control+S"></slab-keyboard-shortcut>
        </button>
        <p>
          Press <slab-keyboard-shortcut keys="?"></slab-keyboard-shortcut> for
          help.
        </p>`,
  );

  await expect(page).toBeAccessible('slab-keyboard-shortcut');
});

test(
  'leaves its keys out of the name of the control it is in',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'userAgentData', {
        get: () => ({ platform: 'Linux' }),
      });
    });

    await render(
      () =>
        html`<button type="button">
          Save <slab-keyboard-shortcut keys="Mod+S"></slab-keyboard-shortcut>
        </button>`,
    );

    await expect(page.getByRole('button')).toHaveAccessibleName('Save');

    await expect(page.locator('body')).toMatchAriaSnapshot(`
    - button "Save"
  `);

    await expect(page.getByRole('button')).toHaveAttribute(
      'aria-keyshortcuts',
      'Control+S',
    );
  },
);

test(
  'reads its keys where it has no control',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'userAgentData', {
        get: () => ({ platform: 'Linux' }),
      });
    });

    await render(
      () =>
        html`<p>
          Press
          <slab-keyboard-shortcut keys="Control+K"></slab-keyboard-shortcut>
          to search.
        </p>`,
    );

    await expect(page.locator('p')).toMatchAriaSnapshot(`
    - paragraph: Press Ctrl+K to search.
  `);
  },
);

test(
  'gives an Option in a Command Palette its keys, out of its name',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-command-palette label="Commands" modal open>
          <slab-option value="new">
            New file
            <slab-keyboard-shortcut keys="Control+N"></slab-keyboard-shortcut>
          </slab-option>
        </slab-command-palette>`,
    );

    await expect(page.getByRole('option')).toHaveAccessibleName('New file');

    await expect(page.getByRole('option')).toHaveAttribute(
      'aria-keyshortcuts',
      'Control+N',
    );

    await expect(page.locator('slab-option')).toHaveJSProperty(
      'text',
      'New file',
    );

    await expect(page).toBeAccessible('slab-command-palette');
  },
);
