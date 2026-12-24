import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'dispatches "input" and "change" events when stepped with the arrow keys',
  { tag: '@keyboard' },
  async ({ browserName, render, page }) => {
    // Playwright's WebKit renders a datetime-local input without editable
    // segments, so there's nothing for a keystroke to land in.
    test.skip(browserName === 'webkit', 'No date or time segments in WebKit');

    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          value="2026-11-29T09:30"
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    await page.locator('[data-test="input"]').focus();

    // Unlike a text input, a datetime-local input dispatches "change" as soon
    // as its value changes rather than on blur. The first segment is the
    // month.
    await expect(host).toDispatchEvents(
      () => page.keyboard.press('ArrowUp'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('value', '2026-12-29T09:30');
  },
);

test(
  'takes its value from what is typed',
  { tag: '@keyboard' },
  async ({ browserName, render, page }) => {
    // Playwright's WebKit renders a datetime-local input without editable
    // segments, so there's nothing for a keystroke to land in.
    test.skip(browserName === 'webkit', 'No date or time segments in WebKit');

    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          value="2026-11-29T09:30"
        ></slab-date-time-field>`,
    );

    // Into the first segment, the month. How focus moves from the year to the
    // hour differs between browsers, so only the month is typed.
    await page.locator('[data-test="input"]').pressSequentially('12');

    // Typed in the browser's locale, and read as ISO.
    await expect(page.locator('slab-date-time-field')).toHaveJSProperty(
      'value',
      '2026-12-29T09:30',
    );
  },
);

test(
  'submits its form on Enter',
  { tag: '@keyboard' },
  async ({ addEventListener, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-date-time-field label="Label"></slab-date-time-field>
        </form>
      `,
    );

    const form = page.locator('form');

    // Otherwise the form navigates and takes the page with it.
    await addEventListener(form, 'submit', { preventDefault: true });

    await expect(form).toDispatchEvents(
      () => page.locator('[data-test="input"]').press('Enter'),
      [{ type: 'submit' }],
    );
  },
);

test(
  'reports its validity on blur',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          required
        ></slab-date-time-field>`,
    );

    await page.locator('[data-test="input"]').focus();
    await page.locator('[data-test="input"]').blur();

    await expect(page.locator('[data-test="input"]')).toHaveJSProperty(
      'ariaInvalid',
      'true',
    );
  },
);

test(
  'cannot be typed into when disabled',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          disabled
        ></slab-date-time-field>`,
    );

    await expect(page.locator('[data-test="input"]')).toBeDisabled();
  },
);

test(
  'cannot be typed into when readonly',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          readonly
        ></slab-date-time-field>`,
    );

    const input = page.locator('[data-test="input"]');

    await input.focus();
    await page.keyboard.type('112920260930P');

    // Whether a readonly datetime-local input takes focus is the browser's
    // call: Chromium focuses it and Firefox doesn't. Either way, nothing typed lands.
    await expect(page.locator('slab-date-time-field')).toHaveJSProperty(
      'value',
      '',
    );
  },
);

test(
  'moves back from its select to its input with Shift+Tab',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          time-zone="Asia/Tokyo"
          time-zones="Asia/Tokyo Europe/Paris"
        ></slab-date-time-field>`,
    );

    // Rather than Tab from the input, which moves through its segments first,
    // however many the browser gives it.
    await page.locator('[data-test="time-zone"]').focus();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('[data-test="input"]')).toBeFocused();
  },
);

test(
  'is `badInput` when partly typed, until its form is reset',
  { tag: '@keyboard' },
  async ({ browserName, render, page }) => {
    // Playwright's WebKit renders this input without editable segments, so
    // there's nothing to type into.
    test.skip(browserName === 'webkit', 'No segments in WebKit');

    await render(
      () => html`
        <form>
          <slab-date-time-field label="Label"></slab-date-time-field>
        </form>
      `,
    );

    const host = page.locator('slab-date-time-field');

    await page.locator('[data-test="input"]').focus();
    await page.keyboard.type('12');

    // Nothing's submitted while it's only partly filled in.
    await expect(page.locator('form')).not.toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [{ type: 'submit' }],
    );

    await expect(host).toHaveJSProperty('validity.badInput', true);

    await page.locator('form').evaluate((form: HTMLFormElement) => {
      form.reset();
    });

    await expect(host).toHaveJSProperty('validity.badInput', false);
  },
);
