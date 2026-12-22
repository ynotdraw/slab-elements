import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type WeekField from './week-field.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-week-field label="Label" value="2026-W12">
        <div slot="description">Description</div>
      </slab-week-field>`,
  );

  await expect(page).toBeAccessible('slab-week-field');
});

test(
  'is accessible while invalid',
  { tag: '@accessibility' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-week-field label="Label" required></slab-week-field>`,
    );

    await callMethod(page.locator('slab-week-field'), 'reportValidity');

    await expect(page).toBeAccessible('slab-week-field');
  },
);

test('label', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-week-field label="Label" value="2025-W52"></slab-week-field>`,
  );

  // Each control is named by the group's label and then its own. The year
  // comes first, since the weeks and their days depend on it. 2025 has no
  // week 53, so it's hidden.
  await expect(page.locator('slab-week-field')).toMatchAriaSnapshot(`
    - group "Label":
      - text: Label Year
      - spinbutton "Label Year": "2025"
      - text: Week
      - combobox "Label Week":
        - option
        - option "Week 1, Dec 30, 2024 – Jan 5, 2025"
        - option /Week 2, .*/
        - option /Week 3, .*/
        - option /Week 4, .*/
        - option /Week 5, .*/
        - option /Week 6, .*/
        - option /Week 7, .*/
        - option /Week 8, .*/
        - option /Week 9, .*/
        - option /Week 10, .*/
        - option /Week 11, .*/
        - option /Week 12, .*/
        - option /Week 13, .*/
        - option /Week 14, .*/
        - option /Week 15, .*/
        - option /Week 16, .*/
        - option /Week 17, .*/
        - option /Week 18, .*/
        - option /Week 19, .*/
        - option /Week 20, .*/
        - option /Week 21, .*/
        - option /Week 22, .*/
        - option /Week 23, .*/
        - option /Week 24, .*/
        - option /Week 25, .*/
        - option /Week 26, .*/
        - option /Week 27, .*/
        - option /Week 28, .*/
        - option /Week 29, .*/
        - option /Week 30, .*/
        - option /Week 31, .*/
        - option /Week 32, .*/
        - option /Week 33, .*/
        - option /Week 34, .*/
        - option /Week 35, .*/
        - option /Week 36, .*/
        - option /Week 37, .*/
        - option /Week 38, .*/
        - option /Week 39, .*/
        - option /Week 40, .*/
        - option /Week 41, .*/
        - option /Week 42, .*/
        - option /Week 43, .*/
        - option /Week 44, .*/
        - option /Week 45, .*/
        - option /Week 46, .*/
        - option /Week 47, .*/
        - option /Week 48, .*/
        - option /Week 49, .*/
        - option /Week 50, .*/
        - option /Week 51, .*/
        - option "Week 52, Dec 22 – 28" [selected]
  `);
});

test(
  'week-label and year-label',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-week-field
          label="Timesheet"
          week-label="Week number"
          year-label="Calendar year"
        ></slab-week-field>`,
    );

    await expect(
      page.getByRole('combobox', { name: 'Timesheet Week number' }),
    ).toBeAttached();

    await expect(
      page.getByRole('spinbutton', { name: 'Timesheet Calendar year' }),
    ).toBeAttached();
  },
);

test(
  'disabled=${true}',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(() => html`<slab-week-field label="Label"></slab-week-field>`);

    await page
      .locator('slab-week-field')
      .evaluate<void, void, WeekField>((element) => {
        element.disabled = true;
      });

    await expect(
      page.getByRole('combobox', { name: 'Label Week' }),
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
        html`<slab-week-field label="Label">
          <div slot="description">Description</div>
        </slab-week-field>`,
    );

    // Both controls are described by it, so it's read on either.
    await expect(
      page.locator('[data-test="week"]'),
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
    await render(() => html`<slab-week-field label="Label"></slab-week-field>`);

    await page.locator('[data-test="year"]').fill('2026');
    await callMethod(page.locator('slab-week-field'), 'reportValidity');

    await expect(
      page.locator('[data-test="year"]'),
    ).toHaveAccessibleDescription('Enter a year and a week.');
  },
);
