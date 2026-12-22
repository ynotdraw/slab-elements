import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'takes its value from a year typed after a month',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-month-field label="Label"></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await page.locator('[data-test="month"]').selectOption('12');

    // A year is a value as soon as it's one, as a native input's year
    // segment is, so "2" is the year 2 on the way to 2026.
    await expect(host).toDispatchEvents(
      () => page.locator('[data-test="year"]').pressSequentially('2026'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'input', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('value', '2026-12');

    // "change" once focus leaves the year, as a number input's is.
    await expect(host).toDispatchEvents(
      () => page.locator('[data-test="year"]').blur(),
      [{ type: 'change', bubbles: true, cancelable: false, composed: true }],
    );
  },
);

test(
  'steps its year with the arrow keys',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          value="2026-12"
        ></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await page.locator('[data-test="year"]').focus();

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('ArrowUp'),
      [{ type: 'input', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(host).toHaveJSProperty('value', '2027-12');
  },
);

test(
  'dispatches no "change" when focus leaves and the value is the same',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          value="2026-12"
        ></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');
    const year = page.locator('[data-test="year"]');

    await year.focus();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowDown');

    await expect(host).not.toDispatchEvents(
      () => year.blur(),
      [{ type: 'change' }],
    );
  },
);

test(
  'dispatches no "input" while only one of the two is filled in',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-month-field label="Label"></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await expect(host).not.toDispatchEvents(
      () => page.locator('[data-test="year"]').pressSequentially('2026'),
      [{ type: 'input' }],
    );

    await expect(host).toHaveJSProperty('value', '');
    await expect(host).toHaveJSProperty('validity.badInput', true);
  },
);

test(
  'submits its form on Enter',
  { tag: '@keyboard' },
  async ({ addEventListener, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-month-field label="Label"></slab-month-field>
        </form>
      `,
    );

    const form = page.locator('form');

    // Otherwise the form navigates and takes the page with it.
    await addEventListener(form, 'submit', { preventDefault: true });

    await expect(form).toDispatchEvents(
      () => page.locator('[data-test="year"]').press('Enter'),
      [{ type: 'submit' }],
    );

    await expect(form).not.toDispatchEvents(
      () => page.locator('[data-test="year"]').press('a'),
      [{ type: 'submit' }],
    );
  },
);

test(
  'reports its validity once focus leaves both controls',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-month-field label="Label" required></slab-month-field>`,
    );

    const month = page.locator('[data-test="month"]');
    const year = page.locator('[data-test="year"]');

    // From one control to the other is still inside the field.
    await month.focus();
    await year.focus();

    await expect(month).toHaveJSProperty('ariaInvalid', 'false');
    await expect(year).toHaveJSProperty('ariaInvalid', 'false');

    await year.blur();

    await expect(month).toHaveJSProperty('ariaInvalid', 'true');
    await expect(year).toHaveJSProperty('ariaInvalid', 'true');
  },
);

test(
  'cannot be changed when disabled',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-month-field label="Label" disabled></slab-month-field>`,
    );

    await expect(page.locator('[data-test="month"]')).toBeDisabled();
    await expect(page.locator('[data-test="year"]')).toBeDisabled();
  },
);

test(
  'cannot be changed when readonly',
  { tag: '@keyboard' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          value="2026-12"
          readonly
        ></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');
    const month = page.locator('[data-test="month"]');

    await page.locator('[data-test="year"]').focus();
    await page.keyboard.type('1');
    await page.keyboard.press('ArrowUp');

    await expect(host).toHaveJSProperty('value', '2026-12');

    // A `<select>` can't be read-only, so every month but the one chosen is
    // disabled, and the select says it's read-only.
    await expect(month).toHaveAttribute('aria-readonly', 'true');
    await expect(month.locator('option:not(:disabled)')).toHaveCount(1);
    await expect(month.locator('option:not(:disabled)')).toHaveText('December');

    await setProperty(host, 'value', '2026-03');

    await expect(month.locator('option:not(:disabled)')).toHaveText('March');

    await setProperty(host, 'readonly', false);

    await expect(month).toHaveAttribute('aria-readonly', 'false');
    await expect(month.locator('option:disabled')).toHaveCount(0);
  },
);
