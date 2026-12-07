import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'has form data for its selected options, not for what is typed',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-autocomplete label="Label" name="name" multiple>
            <slab-option value="one" selected>One</slab-option>
            <slab-option value="two">Two</slab-option>
            <slab-option value="three" selected>Three</slab-option>
          </slab-autocomplete>
        </form>
      `,
    );

    await page.getByRole('combobox').fill('Two');

    await expect(page.locator('form')).toHaveFormData('name', ['one', 'three']);
  },
);

test(
  'keeps options that are filtered out selected',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-autocomplete label="Label" multiple>
          <slab-option value="one">One</slab-option>
          <slab-option value="two">Two</slab-option>
        </slab-autocomplete>
      `,
    );

    const host = page.locator('slab-autocomplete');

    await page.getByRole('combobox').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.type('tw');
    await page.keyboard.press('Enter');

    await expect(host).toHaveJSProperty('values', ['one', 'two']);
  },
);

test(
  'is invalid on submit when required and nothing is selected, and focuses its input',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-autocomplete label="Label" required>
            <slab-option>One</slab-option>
          </slab-autocomplete>

          <button>Submit</button>
        </form>
      `,
    );

    const host = page.locator('slab-autocomplete');
    const input = page.getByRole('combobox');

    await expect(input).toHaveAttribute('aria-required', 'true');
    await expect(input).toHaveAttribute('aria-invalid', 'false');

    await expect(host).toDispatchEvents(
      () => page.getByRole('button').click(),
      [{ type: 'invalid' }],
    );

    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute('aria-invalid', 'true');

    expect(
      await host.evaluate((element) => element.matches(':state(error)')),
    ).toBe(true);
  },
);

test(
  'reports its validity when its input is blurred',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-autocomplete label="Label" required>
          <slab-option>One</slab-option>
        </slab-autocomplete>

        <button>Button</button>
      `,
    );

    await page.getByRole('combobox').focus();
    await page.getByRole('button').focus();

    await expect(page.getByRole('button')).toBeFocused();
    await expect(page.locator('[data-test="validity-message"]')).toBeVisible();

    await expect(page.getByRole('combobox')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  },
);

test(
  'disables its input when disabled, or when its fieldset is',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-autocomplete label="Label" disabled>
          <slab-option>One</slab-option>
        </slab-autocomplete>

        <fieldset disabled>
          <slab-autocomplete label="Label">
            <slab-option>One</slab-option>
          </slab-autocomplete>
        </fieldset>
      `,
    );

    await expect(page.getByRole('combobox').nth(0)).toBeDisabled();
    await expect(page.getByRole('combobox').nth(1)).toBeDisabled();
  },
);
