import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type MonthField from './month-field.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-month-field label="Label" value="2026-12">
        <div slot="description">Description</div>
      </slab-month-field>`,
  );

  await expect(page).toBeAccessible('slab-month-field');
});

test(
  'is accessible while invalid',
  { tag: '@accessibility' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-month-field label="Label" required></slab-month-field>`,
    );

    await callMethod(page.locator('slab-month-field'), 'reportValidity');

    await expect(page).toBeAccessible('slab-month-field');
  },
);

test('label', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-month-field label="Label" value="2026-12"></slab-month-field>`,
  );

  // Each control is named by the group's label and then its own.
  await expect(page.locator('slab-month-field')).toMatchAriaSnapshot(`
    - group "Label":
      - text: Label Month
      - combobox "Label Month":
        - option
        - option "January"
        - option "February"
        - option "March"
        - option "April"
        - option "May"
        - option "June"
        - option "July"
        - option "August"
        - option "September"
        - option "October"
        - option "November"
        - option "December" [selected]
      - text: Year
      - spinbutton "Label Year": "2026"
  `);
});

test(
  'month-label and year-label',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Expires"
          month-label="MM"
          year-label="YYYY"
        ></slab-month-field>`,
    );

    await expect(
      page.getByRole('combobox', { name: 'Expires MM' }),
    ).toBeAttached();

    await expect(
      page.getByRole('spinbutton', { name: 'Expires YYYY' }),
    ).toBeAttached();
  },
);

test(
  'disabled=${true}',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-month-field label="Label"></slab-month-field>`,
    );

    await page
      .locator('slab-month-field')
      .evaluate<void, void, MonthField>((element) => {
        element.disabled = true;
      });

    await expect(
      page.getByRole('combobox', { name: 'Label Month' }),
    ).toBeDisabled();

    await expect(
      page.getByRole('spinbutton', { name: 'Label Year' }),
    ).toBeDisabled();
  },
);

test(
  'slot="description"',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field label="Label">
          <div slot="description">Description</div>
        </slab-month-field>`,
    );

    // Both controls are described by it, so it's read on either.
    await expect(
      page.locator('[data-test="month"]'),
    ).toHaveAccessibleDescription('Description');

    await expect(
      page.locator('[data-test="year"]'),
    ).toHaveAccessibleDescription('Description');
  },
);

test(
  'describes each control with its validity message',
  { tag: '@accessibility' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-month-field label="Label"></slab-month-field>`,
    );

    await page.locator('[data-test="month"]').selectOption('12');
    await callMethod(page.locator('slab-month-field'), 'reportValidity');

    await expect(
      page.locator('[data-test="year"]'),
    ).toHaveAccessibleDescription('Enter a month and a year.');
  },
);
