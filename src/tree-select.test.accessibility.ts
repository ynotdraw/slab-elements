import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type TreeSelect from './tree-select.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () => html`
      <slab-tree-select label="Label" name="name" value="apple">
        <slab-tree-item>
          Fruit
          <slab-tree-item value="apple">Apple</slab-tree-item>
        </slab-tree-item>
        <slab-tree-item disabled>Carrot</slab-tree-item>

        <div slot="description">Description</div>
      </slab-tree-select>
    `,
  );

  await expect(page).toBeAccessible('slab-tree-select');
});

test(
  'is accessible when open',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-tree-select label="Label" multiple open>
          <slab-tree-item expanded>
            Fruit
            <slab-tree-item selected>Apple</slab-tree-item>
          </slab-tree-item>
          <slab-tree-item>Carrot</slab-tree-item>
        </slab-tree-select>
      `,
    );

    // An expanded Tree Item's text includes its children's, which aren't part
    // of its visible label, as in a Tree. Its name is its visible label, as
    // WCAG 2.5.3 asks.
    await expect(page).toBeAccessible('slab-tree-select', [
      'label-content-name-mismatch',
    ]);
  },
);

test(
  'is accessible with a placeholder and a hidden label',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-tree-select label="Label" placeholder="Placeholder" hide-label>
          <slab-tree-item>One</slab-tree-item>
        </slab-tree-select>
      `,
    );

    await expect(page).toBeAccessible('slab-tree-select');
  },
);

test('open', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-tree-select label="Label" placeholder="Choose one">
        <slab-tree-item>
          Fruit
          <slab-tree-item>Apple</slab-tree-item>
        </slab-tree-item>
        <slab-tree-item>Carrot</slab-tree-item>
      </slab-tree-select>`,
  );

  const combobox = page.getByRole('combobox');

  await expect(combobox).toHaveAttribute('aria-haspopup', 'tree');

  await page
    .locator('slab-tree-select')
    .evaluate<void, void, TreeSelect>((element) => {
      element.open = true;
    });

  await expect(page.locator('slab-tree-select')).toMatchAriaSnapshot(`
    - text: Label
    - combobox "Label" [expanded]: Choose one
    - tree "Label":
      - treeitem "Fruit" [expanded=false]
      - treeitem "Carrot" [selected=false]
  `);
});

test('value', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-tree-select label="Label" placeholder="Choose one" multiple>
        <slab-tree-item>
          Fruit
          <slab-tree-item>Apple</slab-tree-item>
        </slab-tree-item>
        <slab-tree-item>Carrot</slab-tree-item>
      </slab-tree-select>`,
  );

  await page
    .locator('slab-tree-select')
    .evaluate<void, void, TreeSelect>((element) => {
      element.values = ['Apple', 'Carrot'];
    });

  await expect(page.locator('slab-tree-select')).toMatchAriaSnapshot(`
    - text: Label
    - combobox "Label": Apple, Carrot
  `);
});

test('disabled', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-tree-select label="Label" disabled>
        <slab-tree-item>One</slab-tree-item>
      </slab-tree-select>`,
  );

  const combobox = page.getByRole('combobox');

  await expect(combobox).toHaveAttribute('aria-disabled', 'true');
  await expect(combobox).not.toHaveAttribute('tabindex');

  await expect(page.locator('slab-tree-select')).toHaveJSProperty(
    'disabled',
    true,
  );

  expect(
    await page
      .locator('slab-tree-select')
      .evaluate((element) => element.matches(':state(disabled)')),
  ).toBe(true);
});

test('required', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-tree-select label="Label" required>
        <slab-tree-item>One</slab-tree-item>
      </slab-tree-select>`,
  );

  await expect(page.getByRole('combobox')).toHaveAttribute(
    'aria-required',
    'true',
  );

  expect(
    await page
      .locator('slab-tree-select')
      .evaluate((element) => element.matches(':state(required)')),
  ).toBe(true);
});

test('with an error', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-tree-select label="Label" required>
        <slab-tree-item>One</slab-tree-item>
      </slab-tree-select>`,
  );

  await page
    .locator('slab-tree-select')
    .evaluate<void, void, TreeSelect>((element) => {
      element.setCustomValidity('message');
      element.reportValidity();
    });

  await expect(page.getByRole('combobox')).toHaveAttribute(
    'aria-invalid',
    'true',
  );

  await expect(page.getByRole('combobox')).toHaveAccessibleDescription(
    'message',
  );

  expect(
    await page
      .locator('slab-tree-select')
      .evaluate((element) => element.matches(':state(error)')),
  ).toBe(true);
});
