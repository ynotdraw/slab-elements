import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'dispatches "input" and "change" when a month is chosen',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          value="2026-12"
        ></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    // A select dispatches "change" as soon as a month is chosen, rather than
    // once focus leaves it.
    await expect(host).toDispatchEvents(
      () => page.locator('[data-test="month"]').selectOption('3'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('value', '2026-03');
  },
);

test(
  "focuses each control when that control's label is clicked",
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-month-field label="Label"></slab-month-field>`,
    );

    await page.locator('[part~="month-label"]').click();
    await expect(page.locator('[data-test="month"]')).toBeFocused();

    await page.locator('[part~="year-label"]').click();
    await expect(page.locator('[data-test="year"]')).toBeFocused();
  },
);

test(
  'focuses its first control when a `<label for>` pointing at it is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () => html`
        <label for="month-field">Elsewhere</label>
        <slab-month-field id="month-field" label="Label"></slab-month-field>
      `,
    );

    await page.getByText('Elsewhere').click();

    await expect(page.locator('[data-test="month"]')).toBeFocused();
  },
);

test(
  'is focused when an outside label is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () => html`
        <label for="control">For</label>

        <label>
          <span>Around</span>
          <slab-month-field id="control" label="Label"></slab-month-field>
        </label>

        <button type="button">Elsewhere</button>
      `,
    );

    const focusable = page.locator('slab-month-field');

    await page.getByText('For', { exact: true }).click();
    await expect(focusable).toBeFocused();

    await page.getByRole('button', { name: 'Elsewhere' }).focus();
    await expect(focusable).not.toBeFocused();

    await page.getByText('Around', { exact: true }).click();
    await expect(focusable).toBeFocused();
  },
);
