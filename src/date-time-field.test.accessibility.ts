import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type DateTimeField from './date-time-field.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-date-time-field label="Label">
        <div slot="description">Description</div>
      </slab-date-time-field>`,
  );

  await expect(page).toBeAccessible('slab-date-time-field');
});

test('label', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-date-time-field
        label="Label"
        time-zone="Asia/Tokyo"
        time-zones="Asia/Tokyo"
        value="2026-11-29T09:30"
        lang="en"
      ></slab-date-time-field>`,
  );

  // The select is named by the field's label and then by its own.
  await expect(page.locator('slab-date-time-field')).toMatchAriaSnapshot(`
    - text: Label
    - textbox "Label"
    - text: Time zone
    - combobox "Label Time zone":
      - option "Asia/Tokyo (GMT+9)" [selected]
  `);
});

test(
  'disabled=${true}',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
    );

    await page
      .locator('slab-date-time-field')
      .evaluate<void, void, DateTimeField>((element) => {
        element.disabled = true;
      });

    await expect(page.locator('slab-date-time-field')).toMatchAriaSnapshot(`
    - textbox "Label" [disabled]
  `);
  },
);

test(
  'readonly=${true}',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
    );

    await page
      .locator('slab-date-time-field')
      .evaluate<void, void, DateTimeField>((element) => {
        element.readonly = true;
      });

    await expect(page.locator('slab-date-time-field')).toMatchAriaSnapshot(`
    - textbox "Label"
  `);
  },
);

test('required', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
  );

  await page
    .locator('slab-date-time-field')
    .evaluate<void, void, DateTimeField>((element) => {
      element.required = true;
    });

  await expect(page.locator('slab-date-time-field')).toMatchAriaSnapshot(`
    - textbox "Label"
  `);
});

test(
  'slot="description"',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
    );

    await page.locator('slab-date-time-field').evaluate((element) => {
      const description = document.createElement('div');

      description.slot = 'description';
      description.textContent = 'Description';
      element.append(description);
    });

    await expect(page.locator('slab-date-time-field')).toMatchAriaSnapshot(`
    - textbox "Label"
    - text: Description
  `);
  },
);
