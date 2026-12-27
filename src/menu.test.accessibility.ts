import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Menu from './menu.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () => html`
      <slab-menu label="Label">
        <button slot="anchor">Anchor</button>
        <slab-menu-item>One</slab-menu-item>
        <slab-menu-item disabled>Two</slab-menu-item>
      </slab-menu>
    `,
  );

  await expect(page).toBeAccessible('slab-menu');
});

test(
  'is accessible when open',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-menu label="Label" open>
          <button slot="anchor">Anchor</button>
          <slab-menu-item>One</slab-menu-item>
          <slab-menu-item disabled>Two</slab-menu-item>
          <slab-menu-item label="Three">Three</slab-menu-item>
        </slab-menu>
      `,
    );

    await expect(page).toBeAccessible('slab-menu');
  },
);

test('has an anchor', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-menu label="Label" placement="bottom">
        <button slot="anchor">Anchor</button>
        <slab-menu-item>One</slab-menu-item>
        <slab-menu-item>Two</slab-menu-item>
        <slab-menu-item>Three</slab-menu-item>
      </slab-menu>`,
  );

  await expect(page.locator('slab-menu')).toMatchAriaSnapshot(`
    - button "Anchor"
  `);
});

test('open', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-menu label="Label" placement="bottom">
        <button slot="anchor">Anchor</button>
        <slab-menu-item>One</slab-menu-item>
        <slab-menu-item>Two</slab-menu-item>
        <slab-menu-item>Three</slab-menu-item>
      </slab-menu>`,
  );

  await page.locator('slab-menu').evaluate<void, void, Menu>((element) => {
    element.open = true;
  });

  await expect(page.locator('slab-menu')).toMatchAriaSnapshot(`
    - button "Anchor" [expanded]
    - menu "Label":
      - menuitem "One"
      - menuitem "Two"
      - menuitem "Three"
  `);
});

test(
  'is accessible when open with checkbox and radio Menu Items in a Menu Group',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-menu label="Label" open>
          <button slot="anchor">Anchor</button>
          <slab-menu-item type="checkbox" checked>Bold</slab-menu-item>
          <slab-menu-group label="Size">
            <slab-menu-item type="radio" checked>Small</slab-menu-item>
            <slab-menu-item type="radio">Large</slab-menu-item>
          </slab-menu-group>
        </slab-menu>
      `,
    );

    await expect(page).toBeAccessible('slab-menu');

    await expect(page.getByRole('menu')).toMatchAriaSnapshot(`
      - menu "Label":
        - menuitemcheckbox "Bold" [checked]
        - group "Size":
          - menuitemradio "Small" [checked]
          - menuitemradio "Large"
    `);
  },
);

test(
  'is accessible with a submenu open',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-menu label="Label" open>
          <button slot="anchor">Anchor</button>
          <slab-menu-item>One</slab-menu-item>
          <slab-menu label="Share">
            <slab-menu-item slot="anchor">Share</slab-menu-item>
            <slab-menu-item>Email</slab-menu-item>
          </slab-menu>
        </slab-menu>
      `,
    );

    await page.getByRole('menuitem', { name: 'Share' }).click();

    await expect(page).toBeAccessible('slab-menu');

    await expect(page.getByRole('menu', { name: 'Label' }))
      .toMatchAriaSnapshot(`
      - menu "Label":
        - menuitem "One"
        - menuitem "Share" [expanded]
        - menu "Share":
          - menuitem "Email"
    `);
  },
);

test(
  'is accessible with links',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-menu label="Label" open>
          <button slot="anchor">Anchor</button>
          <slab-menu-item href="#one">One</slab-menu-item>
          <slab-menu-item href="#two" label="Two pages">Two</slab-menu-item>
        </slab-menu>
      `,
    );

    await expect(page).toBeAccessible('slab-menu');

    await expect(page.getByRole('menu')).toMatchAriaSnapshot(`
      - menu "Label":
        - /children: equal
        - menuitem "One"
        - menuitem "Two pages"
    `);
  },
);

test(
  'is accessible while it loads its first Menu Items',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-menu label="Label" open busy>
          <button slot="anchor">Anchor</button>
          <span slot="loading">Loading…</span>
        </slab-menu>
      `,
    );

    await expect(page).toBeAccessible('slab-menu');
    await expect(page.getByRole('menu')).toHaveAttribute('aria-busy', 'true');
  },
);
