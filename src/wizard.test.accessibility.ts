import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<form>
        <slab-wizard>
          <slab-steps slot="steps" label="Sign up">
            <slab-steps-step>Account</slab-steps-step>
            <slab-steps-step>Profile</slab-steps-step>
          </slab-steps>
          <slab-wizard-panel label="Account">
            <slab-text-field label="Name"></slab-text-field>
          </slab-wizard-panel>
          <slab-wizard-panel label="Profile">
            <slab-text-field label="Bio"></slab-text-field>
          </slab-wizard-panel>
        </slab-wizard>
      </form>`,
  );

  await expect(page).toBeAccessible('slab-wizard');
});

test('step=${1}', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-wizard>
        <slab-steps slot="steps" label="Sign up">
          <slab-steps-step>Account</slab-steps-step>
          <slab-steps-step>Profile</slab-steps-step>
        </slab-steps>
        <slab-wizard-panel label="Account">
          <input aria-label="Name" />
        </slab-wizard-panel>
        <slab-wizard-panel label="Profile">
          <input aria-label="Bio" />
        </slab-wizard-panel>
      </slab-wizard>`,
  );

  await expect(page.locator('slab-wizard')).toMatchAriaSnapshot(`
    - list "Sign up":
      - listitem: Account
      - listitem: Profile
    - group "Account":
      - textbox "Name"
    - button "Back" [disabled]
    - button "Next"
  `);
});

test(
  'step=${2} in a form',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-wizard step="2">
            <slab-wizard-panel label="Account">Account</slab-wizard-panel>
            <slab-wizard-panel label="Profile">Profile</slab-wizard-panel>
          </slab-wizard>
        </form>`,
    );

    await expect(page.locator('slab-wizard')).toMatchAriaSnapshot(`
      - group "Profile"
      - button "Back"
      - button "Submit"
    `);
  },
);

test(
  'names its buttons with its labels, also when icons are slotted',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-wizard
            back-label="Zurück"
            next-label="Weiter"
            submit-label="Absenden"
          >
            <svg slot="back-icon" aria-hidden="true"></svg>
            <slab-wizard-panel label="Eins">Eins</slab-wizard-panel>
            <slab-wizard-panel label="Zwei">Zwei</slab-wizard-panel>
          </slab-wizard>
        </form>`,
    );

    await expect(page.locator('slab-wizard')).toMatchAriaSnapshot(`
      - group "Eins"
      - button "Zurück" [disabled]
      - button "Weiter"
    `);

    await page.getByRole('button', { name: 'Weiter' }).click();

    await expect(page.getByRole('button', { name: 'Absenden' })).toBeVisible();
  },
);

test(
  'matches :state(first) and :state(last)',
  { tag: '@accessibility' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-wizard>
          <slab-wizard-panel label="One">One</slab-wizard-panel>
          <slab-wizard-panel label="Two">Two</slab-wizard-panel>
        </slab-wizard>`,
    );

    const host = page.locator('slab-wizard');

    await expect(host).toHaveJSProperty('step', 1);

    expect(
      await host.evaluate((element) => [
        element.matches(':state(first)'),
        element.matches(':state(last)'),
      ]),
    ).toStrictEqual([true, false]);

    await setAttribute(host, 'step', '2');
    await expect(host).toHaveJSProperty('step', 2);

    expect(
      await host.evaluate((element) => [
        element.matches(':state(first)'),
        element.matches(':state(last)'),
      ]),
    ).toStrictEqual([false, true]);
  },
);
