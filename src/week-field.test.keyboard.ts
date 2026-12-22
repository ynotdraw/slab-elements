import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'takes its value from a year typed after a week',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(() => html`<slab-week-field label="Label"></slab-week-field>`);

    const host = page.locator('slab-week-field');

    await page.locator('[data-test="week"]').selectOption('12');

    // A year is a value as soon as it's one with that week, as a native
    // input's year segment is, so "2" is the year 2 on the way to 2026.
    await expect(host).toDispatchEvents(
      () => page.locator('[data-test="year"]').pressSequentially('2026'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'input', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('value', '2026-W12');

    // "change" once focus leaves the year, as a number input's is.
    await expect(host).toDispatchEvents(
      () => page.keyboard.press('Tab'),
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
        html`<slab-week-field
          label="Label"
          value="2026-W12"
        ></slab-week-field>`,
    );

    const host = page.locator('slab-week-field');

    await page.locator('[data-test="year"]').focus();

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('ArrowUp'),
      [{ type: 'input', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(host).toHaveJSProperty('value', '2027-W12');
  },
);

test(
  'dispatches no "change" when focus leaves and the value is the same',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-week-field
          label="Label"
          value="2026-W12"
        ></slab-week-field>`,
    );

    const host = page.locator('slab-week-field');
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
    await render(() => html`<slab-week-field label="Label"></slab-week-field>`);

    const host = page.locator('slab-week-field');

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
          <slab-week-field label="Label"></slab-week-field>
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
      () => html`<slab-week-field label="Label" required></slab-week-field>`,
    );

    const week = page.locator('[data-test="week"]');
    const year = page.locator('[data-test="year"]');

    // From one control to the other is still inside the field.
    await year.focus();
    await week.focus();

    await expect(week).toHaveJSProperty('ariaInvalid', 'false');
    await expect(year).toHaveJSProperty('ariaInvalid', 'false');

    await week.blur();

    await expect(week).toHaveJSProperty('ariaInvalid', 'true');
    await expect(year).toHaveJSProperty('ariaInvalid', 'true');
  },
);

test(
  'cannot be changed when disabled',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-week-field label="Label" disabled></slab-week-field>`,
    );

    await expect(page.locator('[data-test="week"]')).toBeDisabled();
    await expect(page.locator('[data-test="year"]')).toBeDisabled();
  },
);

test(
  'cannot be changed when readonly',
  { tag: '@keyboard' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-week-field
          label="Label"
          value="2026-W12"
          readonly
        ></slab-week-field>`,
    );

    const host = page.locator('slab-week-field');
    const week = page.locator('[data-test="week"]');

    await page.locator('[data-test="year"]').focus();
    await page.keyboard.type('1');
    await page.keyboard.press('ArrowUp');

    await expect(host).toHaveJSProperty('value', '2026-W12');

    // A `<select>` can't be read-only, so every week but the one chosen is
    // disabled, and the select says it's read-only.
    await expect(week).toHaveAttribute('aria-readonly', 'true');
    await expect(week.locator('option:not(:disabled)')).toHaveCount(1);

    await expect(week.locator('option:not(:disabled)')).toHaveText(
      'Week 12, Mar 16 – 22',
    );

    await setProperty(host, 'value', '2026-W03');

    await expect(week.locator('option:not(:disabled)')).toHaveText(
      'Week 3, Jan 12 – 18',
    );

    await setProperty(host, 'readonly', false);

    await expect(week).toHaveAttribute('aria-readonly', 'false');

    await expect(week.locator('option:disabled')).toHaveCount(0);
  },
);
