import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-color-swatch-picker
        label="Label"
        swatches="#ff0000 #00ff00"
        value="#ff0000"
      >
        <div slot="description">Description</div>
      </slab-color-swatch-picker>`,
  );

  await expect(page).toBeAccessible('slab-color-swatch-picker');
});

test('label', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-color-swatch-picker
        label="Label"
        swatches="#FF0000 #0f0 #0000ff80 nope"
        value="#ff0000"
      ></slab-color-swatch-picker>`,
  );

  // Normalized, as `value` is, and without the one that isn't a color.
  await expect(page.locator('slab-color-swatch-picker')).toMatchAriaSnapshot(`
    - text: Label
    - listbox "Label":
      - option "#ff0000" [selected]
      - option "#00ff00"
      - option "#0000ff80"
  `);
});

test(
  'is described by its description',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker label="Label" swatches="#ff0000">
          <span slot="description">Description</span>
        </slab-color-swatch-picker>`,
    );

    await expect(
      page.getByRole('listbox', { name: 'Label' }),
    ).toHaveAccessibleDescription('Description');
  },
);

test(
  'marks its swatches disabled when `disabled` is set',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000"
          disabled
        ></slab-color-swatch-picker>`,
    );

    await expect(page.getByRole('option', { name: '#ff0000' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
);

test(
  'marks its listbox invalid once its validity is reported',
  { tag: '@accessibility' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000"
        ></slab-color-swatch-picker>`,
    );

    const host = page.locator('slab-color-swatch-picker');
    const listbox = page.getByRole('listbox', { name: 'Label' });

    await callMethod(host, 'setCustomValidity', 'Message');
    await expect(listbox).toHaveAttribute('aria-invalid', 'false');

    await callMethod(host, 'reportValidity');
    await expect(listbox).toHaveAttribute('aria-invalid', 'true');
    await expect(listbox).toHaveAccessibleDescription('Message');
  },
);
