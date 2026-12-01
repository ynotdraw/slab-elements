import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-date-time-picker
        label="Label"
        time-zone="America/Chicago"
        time-zones="America/Chicago America/New_York"
        value="2026-09-28T09:30"
      >
        <div slot="description">Description</div>
      </slab-date-time-picker>`,
  );

  await expect(page).toBeAccessible('slab-date-time-picker');
});

test(
  'is accessible while open',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-picker
          label="Label"
          time-zone="America/Chicago"
          time-zones="America/Chicago America/New_York"
          value="2026-09-28T09:30"
        ></slab-date-time-picker>`,
    );

    await page.locator('[data-test="button"]').click();
    await expect(page.locator('[data-test="popover"]')).toBeVisible();

    await expect(page).toBeAccessible('slab-date-time-picker');
  },
);

test('label', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-date-time-picker
        label="Label"
        time-zone="America/Chicago"
        time-zones="America/Chicago"
      ></slab-date-time-picker>`,
  );

  await expect(page.locator('slab-date-time-picker')).toMatchAriaSnapshot(`
    - text: Label
    - textbox "Label"
    - button "Choose date and time" [expanded=false]
    - text: Time zone
    - combobox "Label Time zone":
      - option /America\\/Chicago/ [selected]
  `);
});

test(
  'button-label and time-label',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-picker
          label="Label"
          button-label="Pick a day and time"
          time-label="Starts at"
        ></slab-date-time-picker>`,
    );

    await expect(page.locator('[data-test="button"]')).toHaveAccessibleName(
      'Pick a day and time',
    );

    // A closed popover's contents have no accessible name.
    await page.locator('[data-test="button"]').click();

    await expect(page.locator('[data-test="time"]')).toHaveAccessibleName(
      'Starts at',
    );
  },
);

test('open', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-date-time-picker
        label="Label"
        value="2026-09-28T09:30"
      ></slab-date-time-picker>`,
  );

  await page.locator('[data-test="button"]').click();

  await expect(page.locator('[data-test="button"]')).toHaveAttribute(
    'aria-expanded',
    'true',
  );

  await expect(page.locator('[data-test="button"]')).toHaveAttribute(
    'aria-haspopup',
    'dialog',
  );

  const dialog = page.getByRole('dialog', { name: 'Label' });

  await expect(dialog).toBeVisible();

  await expect(
    dialog.getByRole('gridcell', { name: 'Monday, September 28, 2026' }),
  ).toHaveAttribute('aria-selected', 'true');

  await expect(dialog.getByLabel('Time', { exact: true })).toHaveValue('09:30');
});

test(
  'disabled=${true}',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-picker
          label="Label"
          disabled
        ></slab-date-time-picker>`,
    );

    await expect(page.locator('[data-test="input"]')).toBeDisabled();
    await expect(page.locator('[data-test="button"]')).toBeDisabled();
  },
);
