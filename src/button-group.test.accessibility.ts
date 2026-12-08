import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () => html`
      <slab-button-group label="Label">
        <button>One</button>
        <button disabled>Two</button>
      </slab-button-group>
    `,
  );

  await expect(page).toBeAccessible('slab-button-group');
});

test(
  'is accessible when vertical',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-button-group label="Label" orientation="vertical">
          <button>One</button>
        </slab-button-group>
      `,
    );

    await expect(page).toBeAccessible('slab-button-group');
  },
);

test('has a group', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-button-group label="Label">
        <button>One</button>
        <button>Two</button>
        <button>Three</button>
      </slab-button-group>`,
  );

  await expect(page.locator('slab-button-group')).toMatchAriaSnapshot(`
    - group "Label":
      - button "One"
      - button "Two"
      - button "Three"
  `);
});

test(
  'is accessible as a split button',
  { tag: '@accessibility' },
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

    await expect(page).toBeAccessible('slab-button-group');

    await expect(page.locator('slab-button-group')).toMatchAriaSnapshot(`
      - group "Save":
        - button "Save"
        - button "More ways to save" [expanded=false]
    `);
  },
);
