import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'moves between panels with Back and Next, focusing each',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-wizard>
          <slab-wizard-panel label="One">One</slab-wizard-panel>
          <slab-wizard-panel label="Two">Two</slab-wizard-panel>
          <slab-wizard-panel label="Three">Three</slab-wizard-panel>
        </slab-wizard>`,
    );

    const host = page.locator('slab-wizard');
    const back = page.getByRole('button', { name: 'Back' });
    const next = page.getByRole('button', { name: 'Next' });

    await expect(back).toHaveAttribute('aria-disabled', 'true');

    await expect(host).not.toDispatchEvents(
      () => back.click({ force: true }),
      [{ type: 'change' }],
    );

    await expect(host).toHaveJSProperty('step', 1);

    await expect(host).toDispatchEvents(
      () => next.click(),
      [{ type: 'change', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(host).toHaveJSProperty('step', 2);
    await expect(page.getByRole('group', { name: 'Two' })).toBeFocused();
    await expect(page.getByText('One', { exact: true })).toBeHidden();
    await expect(back).toHaveAttribute('aria-disabled', 'false');

    await next.click();
    await expect(page.getByRole('group', { name: 'Three' })).toBeFocused();

    // Without a form, there's nothing to submit.
    await expect(next).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Submit' })).toHaveCount(0);

    await expect(host).toDispatchEvents(
      () => back.click(),
      [{ type: 'change', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(host).toHaveJSProperty('step', 2);
    await expect(page.getByRole('group', { name: 'Two' })).toBeFocused();
  },
);

test(
  'stays on a panel with an invalid field when Next is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-wizard>
          <slab-wizard-panel label="One">
            <slab-text-field label="Name" required></slab-text-field>
            <input aria-label="Email" type="email" value="nope" />
            <input aria-label="Phone" type="tel" pattern="[0-9]+" value="x" />
          </slab-wizard-panel>
          <slab-wizard-panel label="Two">Two</slab-wizard-panel>
        </slab-wizard>`,
    );

    const host = page.locator('slab-wizard');
    const next = page.getByRole('button', { name: 'Next' });

    await expect(host).not.toDispatchEvents(
      () => next.click(),
      [{ type: 'change' }],
    );

    await expect(host).toHaveJSProperty('step', 1);
    await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused();

    await expect(page.locator('slab-text-field')).toMatchAriaSnapshot(`
      - text: Name
      - textbox "Name" [invalid]
      - text: Please fill out this field.
    `);

    await page.getByRole('textbox', { name: 'Name' }).fill('Ada');
    await page.getByRole('textbox', { name: 'Email' }).fill('ada@example.com');

    await next.click();
    await expect(host).toHaveJSProperty('step', 1);
    await expect(page.getByRole('textbox', { name: 'Phone' })).toBeFocused();

    await page.getByRole('textbox', { name: 'Phone' }).fill('555');

    // The field's own "change", as it loses focus, and then the Wizard's.
    await expect(host).toDispatchEvents(
      () => next.click(),
      [
        { type: 'change', composed: false },
        { type: 'change', composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('step', 2);
  },
);

test(
  'goes to a Step clicked in a navigable Steps, checking each panel on the way',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-wizard>
          <slab-steps slot="steps" label="Sign up" navigable>
            <slab-steps-step>Account</slab-steps-step>
            <slab-steps-step>Profile</slab-steps-step>
            <slab-steps-step>Review</slab-steps-step>
          </slab-steps>

          <slab-wizard-panel label="Account">
            <input aria-label="Name" />
          </slab-wizard-panel>

          <slab-wizard-panel label="Profile">
            <input aria-label="Bio" required />
          </slab-wizard-panel>

          <slab-wizard-panel label="Review">Review</slab-wizard-panel>
        </slab-wizard>`,
    );

    const host = page.locator('slab-wizard');
    const steps = page.locator('slab-steps');

    // Stops at Profile, whose field is invalid.
    await expect(host).toDispatchEvents(
      () => page.getByRole('button', { name: 'Review' }).click(),
      [{ type: 'change' }],
    );

    await expect(host).toHaveJSProperty('step', 2);
    await expect(steps).toHaveJSProperty('step', 2);
    await expect(page.getByRole('textbox', { name: 'Bio' })).toBeFocused();

    // The Steps' own "change" goes no further than the Wizard.
    expect(
      await page.evaluate(() => {
        const types: string[] = [];

        document.body.addEventListener('change', (event) => {
          types.push((event.target as Element).localName);
        });

        document
          .querySelector('slab-steps-step')
          ?.shadowRoot?.querySelector('button')
          ?.click();

        return types;
      }),
    ).toStrictEqual(['slab-wizard']);

    await expect(host).toHaveJSProperty('step', 1);
    await expect(page.getByRole('group', { name: 'Account' })).toBeFocused();

    // A Step that's already current goes nowhere.
    await expect(host).not.toDispatchEvents(
      () => page.getByRole('button', { name: 'Account' }).click(),
      [{ type: 'change' }],
    );

    await page.getByRole('button', { name: 'Profile' }).click();
    await page.getByRole('textbox', { name: 'Bio' }).fill('Hi');
    await page.getByRole('button', { name: 'Review' }).click();

    await expect(host).toHaveJSProperty('step', 3);
    await expect(steps).toHaveJSProperty('step', 3);
  },
);

test(
  'submits its form with Submit on the last step',
  { tag: '@mouse' },
  async ({ addEventListener, render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-wizard step="2">
            <slab-wizard-panel label="One">
              <input aria-label="Name" name="name" required />
            </slab-wizard-panel>
            <slab-wizard-panel label="Two">
              <input aria-label="Email" name="email" type="email" />
            </slab-wizard-panel>
          </slab-wizard>
          <input aria-label="Outside" name="outside" required />
        </form>`,
    );

    const host = page.locator('slab-wizard');
    const form = page.locator('form');
    const submit = page.getByRole('button', { name: 'Submit' });

    await addEventListener(form, 'submit', { preventDefault: true });

    // Back to the first panel, whose field was skipped from code.
    await expect(form).not.toDispatchEvents(
      () => submit.click(),
      [{ type: 'submit' }],
    );

    await expect(host).toHaveJSProperty('step', 1);
    await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused();

    await page.getByRole('textbox', { name: 'Name' }).fill('Ada');
    await page.getByRole('button', { name: 'Next' }).click();

    // A field outside the Wizard is checked too, without a panel to go to.
    await expect(form).not.toDispatchEvents(
      () => submit.click(),
      [{ type: 'submit' }],
    );

    await expect(host).toHaveJSProperty('step', 2);
    await expect(page.getByRole('textbox', { name: 'Outside' })).toBeFocused();

    await page.getByRole('textbox', { name: 'Outside' }).fill('Yes');

    await expect(form).toDispatchEvents(
      () => submit.click(),
      [{ type: 'submit', defaultPrevented: true }],
    );

    await expect(form).toHaveFormData('name', 'Ada');
  },
);

test(
  'lets a submit button of the page’s own submit, checking the form first',
  { tag: '@mouse' },
  async ({ addEventListener, render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-wizard>
            <slab-wizard-panel label="One">
              <input aria-label="Name" />
            </slab-wizard-panel>
            <slab-wizard-panel label="Two">
              <input aria-label="Email" required />
            </slab-wizard-panel>
          </slab-wizard>
          <button>Save</button>
          <button formnovalidate>Save draft</button>
        </form>`,
    );

    const host = page.locator('slab-wizard');
    const form = page.locator('form');

    await addEventListener(form, 'submit', { preventDefault: true });

    await expect(form).not.toDispatchEvents(
      () => page.getByRole('button', { name: 'Save', exact: true }).click(),
      [{ type: 'submit' }],
    );

    await expect(host).toHaveJSProperty('step', 2);
    await expect(page.getByRole('textbox', { name: 'Email' })).toBeFocused();

    await expect(form).toDispatchEvents(
      () => page.getByRole('button', { name: 'Save draft' }).click(),
      [{ type: 'submit', defaultPrevented: true }],
    );
  },
);

test(
  'submits without checking when its form was `novalidate`',
  { tag: '@mouse' },
  async ({ addEventListener, render, page }) => {
    await render(
      () =>
        html`<form novalidate>
          <slab-wizard step="2">
            <slab-wizard-panel label="One">
              <input aria-label="Name" required />
            </slab-wizard-panel>
            <slab-wizard-panel label="Two">Two</slab-wizard-panel>
          </slab-wizard>
        </form>`,
    );

    const form = page.locator('form');

    await addEventListener(form, 'submit', { preventDefault: true });

    await expect(form).toDispatchEvents(
      () => page.getByRole('button', { name: 'Submit' }).click(),
      [{ type: 'submit', defaultPrevented: true }],
    );

    await expect(page.locator('slab-wizard')).toHaveJSProperty('step', 2);
  },
);
