import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Tree from './tree.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () => html`
      <slab-tree label="Label">
        <slab-tree-item expanded>
          One
          <slab-tree-item selected>Two</slab-tree-item>
          <slab-tree-item disabled>Three</slab-tree-item>
        </slab-tree-item>
        <slab-tree-item label="Four">Four</slab-tree-item>
      </slab-tree>
    `,
  );

  // Axe 4.14 checks that an element's name includes its text. A Tree Item's
  // text includes the text of the Tree Items nested in it, which aren't part
  // of its visible label, so "One" is reported for not being named "One Two
  // Three". Its name, "One", is its visible label, as WCAG 2.5.3 asks.
  await expect(page).toBeAccessible('slab-tree', [
    'label-content-name-mismatch',
  ]);
});

test('has a tree', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-tree label="Label">
        <slab-tree-item expanded>
          One
          <slab-tree-item>Two</slab-tree-item>
          <slab-tree-item>
            Three
            <slab-tree-item>Four</slab-tree-item>
          </slab-tree-item>
        </slab-tree-item>
        <slab-tree-item>Five</slab-tree-item>
      </slab-tree>`,
  );

  await expect(page.locator('slab-tree')).toMatchAriaSnapshot(`
    - tree "Label":
      - treeitem "One" [expanded]:
        - group:
          - treeitem "Two"
          - treeitem "Three"
      - treeitem "Five"
  `);
});

test(
  'is accessible when `multiple`',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-tree label="Label" multiple>
          <slab-tree-item selected>One</slab-tree-item>
          <slab-tree-item selected>Two</slab-tree-item>
        </slab-tree>
      `,
    );

    await expect(page).toBeAccessible('slab-tree');
  },
);

test(
  'is accessible when virtual',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-tree::part(tree) {
              block-size: 200px;
            }
          </style>

          <slab-tree label="Label" virtual>
            <slab-tree-item expanded>
              Parent
              ${Array.from({ length: 100 }, (_, index) => {
                return html`<slab-tree-item>Child ${index}</slab-tree-item>`;
              })}
            </slab-tree-item>
          </slab-tree>`,
    );

    await page.getByRole('tree').evaluate((element) => {
      element.scrollTop = 1000;
    });

    // As in "is accessible", Parent's text includes its children's, which
    // aren't part of its name.
    await expect(page).toBeAccessible('slab-tree', [
      'label-content-name-mismatch',
    ]);
  },
);

test(
  'gives its rendered Tree Items their positions among their siblings when virtual',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-tree::part(tree) {
              block-size: 200px;
            }

            slab-tree-item::part(label) {
              block-size: 20px;
            }
          </style>

          <slab-tree label="Label" virtual>
            <slab-tree-item expanded>
              Parent
              ${Array.from({ length: 1000 }, (_, index) => {
                return html`<slab-tree-item>Child ${index}</slab-tree-item>`;
              })}
            </slab-tree-item>
            <slab-tree-item>Sibling</slab-tree-item>
          </slab-tree>`,
    );

    const parent = page.getByRole('treeitem', { name: 'Parent' });

    await expect(parent).toHaveAttribute('aria-posinset', '1');
    await expect(parent).toHaveAttribute('aria-setsize', '2');

    await expect(
      page.getByRole('treeitem', { name: 'Child 0', exact: true }),
    ).toHaveAttribute('aria-setsize', '1000');

    await page.keyboard.press('Tab');
    await page.keyboard.press('End');

    await expect(
      page.getByRole('treeitem', { name: 'Sibling' }),
    ).toHaveAttribute('aria-posinset', '2');

    await page.keyboard.press('ArrowUp');

    await expect(
      page.getByRole('treeitem', { name: 'Child 999', exact: true }),
    ).toHaveAttribute('aria-posinset', '1000');

    // Not in the accessibility tree, so it has no need of one.
    await expect(
      page.locator('slab-tree-item[aria-label="Child 0"]'),
    ).not.toHaveAttribute('aria-posinset');
  },
);

test(
  'keeps its active Tree Item in the accessibility tree when it is scrolled away from and virtual',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-tree::part(tree) {
              block-size: 200px;
            }

            slab-tree-item::part(label) {
              block-size: 20px;
            }
          </style>

          <slab-tree label="Label" virtual>
            ${Array.from({ length: 1000 }, (_, index) => {
              return html`<slab-tree-item>Item ${index}</slab-tree-item>`;
            })}
          </slab-tree>`,
    );

    const tree = page.getByRole('tree');

    await page.keyboard.press('Tab');
    await page.keyboard.press('End');

    await tree.evaluate((element) => {
      element.scrollTop = 0;
    });

    await expect(
      page.getByRole('treeitem', { name: 'Item 0', exact: true }),
    ).toBeVisible();

    const item = page.getByRole('treeitem', { name: 'Item 999', exact: true });

    // In the tree, so `aria-activedescendant` still points at something, but
    // not seen.
    await expect(item).toBeAttached();
    expect(await item.boundingBox()).toMatchObject({ height: 0 });
    await expect(item).toHaveAttribute('aria-posinset', '1000');

    await expect(tree).toMatchAriaSnapshot(`
      - tree "Label":
        - treeitem "Item 0"
    `);
  },
);

test(
  'is accessible when `reorderable`, with `expandable` and `busy` Tree Items',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-tree label="Label" reorderable>
          <slab-tree-item expandable expanded busy>
            One
            <span slot="loading">Loading…</span>
          </slab-tree-item>
          <slab-tree-item expandable>Two</slab-tree-item>
          <slab-tree-item>Three</slab-tree-item>
        </slab-tree>
      `,
    );

    // The same false positive as in "is accessible": the loading text is in
    // the Tree Item's text, but not its visible label, which is its name.
    await expect(page).toBeAccessible('slab-tree', [
      'label-content-name-mismatch',
    ]);

    // The loading text is hidden, where `aria-busy` says it's loading.
    await expect(page.locator('slab-tree')).toMatchAriaSnapshot(`
      - tree "Label":
        - treeitem "One" [expanded]
        - treeitem "Two"
        - treeitem "Three"
    `);

    await expect(page.getByRole('tree')).toHaveAccessibleDescription(
      'To move the active item, hold Control or Command and Shift, and press the up or down arrow key to move it among the items beside it, or the left or right arrow key to move it out of its parent or into the item above it.',
    );

    await expect(page.getByRole('treeitem', { name: 'One' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  },
);

test(
  'describes the tree with `instructions-label` when `reorderable`',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-tree label="Label" instructions-label="Instructions" reorderable>
          <slab-tree-item>One</slab-tree-item>
        </slab-tree>
      `,
    );

    await expect(page.getByRole('tree')).toHaveAccessibleDescription(
      'Instructions',
    );

    await page.locator('slab-tree').evaluate((element: Tree) => {
      element.reorderable = false;
    });

    await expect(page.getByRole('tree')).toHaveAccessibleDescription('');
  },
);
