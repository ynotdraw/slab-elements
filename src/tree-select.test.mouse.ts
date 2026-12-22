import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'opens and closes when its combobox is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item>One</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');
    const combobox = page.getByRole('combobox');

    await combobox.click();

    await expect(host).toHaveAttribute('open');
    await expect(combobox).toBeFocused();

    // A click on the combobox isn't a click outside the popover, so it isn't
    // dismissed first and then opened again.
    await combobox.click();

    await expect(host).not.toHaveAttribute('open');
  },
);

test(
  'selects a clicked Tree Item and closes, keeping focus',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item>
            Fruit
            <slab-tree-item value="apple">Apple</slab-tree-item>
          </slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await page.getByRole('combobox').click();

    // A Tree Item with children expands rather than being selected.
    await expect(host).not.toDispatchEvents(
      () => page.getByRole('treeitem', { name: 'Fruit' }).click(),
      [{ type: 'change' }],
    );

    await expect(host).toHaveAttribute('open');

    await expect(page.locator('slab-tree-item').first()).toHaveAttribute(
      'expanded',
    );

    await expect(host).toDispatchEvents(
      () => page.getByRole('treeitem', { name: 'Apple' }).click(),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
        { type: 'toggle', bubbles: false, cancelable: false, composed: false },
      ],
    );

    await expect(host).toHaveJSProperty('value', 'apple');
    await expect(host).not.toHaveAttribute('open');
    await expect(page.getByRole('combobox')).toBeFocused();

    // One that's already selected closes it again, without "change".
    await page.getByRole('combobox').click();

    await expect(host).not.toDispatchEvents(
      () => page.getByRole('treeitem', { name: 'Apple' }).click(),
      [{ type: 'change' }],
    );

    await expect(host).not.toHaveAttribute('open');
  },
);

test(
  'does nothing when a disabled Tree Item or the space around the Tree Items is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-tree-select::part(popover) {
              padding: 2rem;
            }
          </style>

          <slab-tree-select label="Label">
            <slab-tree-item disabled>One</slab-tree-item>
          </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await page.getByRole('combobox').click();
    await page.getByRole('treeitem').dispatchEvent('click');
    await page.locator('[part="popover"]').click({ position: { x: 4, y: 4 } });

    await expect(host).toHaveAttribute('open');
    await expect(host).toHaveJSProperty('value', '');
  },
);

test(
  'toggles a clicked Tree Item and stays open when `multiple`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label" multiple>
          <slab-tree-item>One</slab-tree-item>
          <slab-tree-item>Two</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await page.getByRole('combobox').click();
    await page.getByRole('treeitem', { name: 'One' }).click();
    await page.getByRole('treeitem', { name: 'Two' }).click();

    await expect(host).toHaveAttribute('open');
    await expect(host).toHaveJSProperty('values', ['One', 'Two']);

    await page.getByRole('treeitem', { name: 'One' }).click();

    await expect(host).toHaveJSProperty('values', ['Two']);
  },
);

test(
  'closes when something outside it is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
            <slab-tree-item>One</slab-tree-item>
          </slab-tree-select>

          <button>Button</button>`,
    );

    const host = page.locator('slab-tree-select');

    await page.getByRole('combobox').click();
    await page.getByRole('button').click();

    await expect(host).not.toHaveAttribute('open');
  },
);

test(
  'focuses its combobox when its label is clicked, unless it is disabled',
  { tag: '@mouse' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item>One</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await page.getByText('Label').click();

    await expect(page.getByRole('combobox')).toBeFocused();

    await page.getByRole('combobox').blur();
    await setAttribute(host, 'disabled', '');
    await page.getByText('Label').click();

    await expect(page.getByRole('combobox')).not.toBeFocused();
  },
);
