import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'focuses its input when its label is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
    );

    await page.locator('[part~="label"]').click();

    await expect(page.locator('[data-test="input"]')).toBeFocused();
  },
);

// The picker is the browser's and isn't in the page, so what's left to click
// is the host itself.
test(
  'focuses its input when a `<label for>` pointing at it is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () => html`
        <label for="date-time-field">Elsewhere</label>
        <slab-date-time-field
          id="date-time-field"
          label="Label"
        ></slab-date-time-field>
      `,
    );

    await page.getByText('Elsewhere').click();

    await expect(page.locator('[data-test="input"]')).toBeFocused();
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
          <slab-date-time-field
            id="control"
            label="Label"
          ></slab-date-time-field>
        </label>

        <button type="button">Elsewhere</button>
      `,
    );

    const focusable = page.locator('slab-date-time-field');

    await page.getByText('For', { exact: true }).click();
    await expect(focusable).toBeFocused();

    await page.getByRole('button', { name: 'Elsewhere' }).focus();
    await expect(focusable).not.toBeFocused();

    await page.getByText('Around', { exact: true }).click();
    await expect(focusable).toBeFocused();
  },
);

test(
  'dispatches "input" and "change" events when a time zone is chosen',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          time-zone="America/New_York"
          value="2026-11-29T09:30"
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    await expect(host).toDispatchEvents(
      () => page.locator('[data-test="time-zone"]').selectOption('Asia/Tokyo'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('timeZone', 'Asia/Tokyo');
    await expect(host).toHaveJSProperty('value', '2026-11-29T09:30');
  },
);
