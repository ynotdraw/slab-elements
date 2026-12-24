import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Wizard from './wizard.js';

// Which panels are shown, by label.
function getShown(page: import('@playwright/test').Page) {
  return page
    .locator('slab-wizard')
    .evaluate<string[], void, Wizard>((element) => {
      return element.panels
        .filter((panel) => !panel.hidden)
        .map((panel) => panel.label ?? '');
    });
}

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-wizard>
        <slab-wizard-panel label="One">One</slab-wizard-panel>
      </slab-wizard>`,
  );

  await expect(page.locator('slab-wizard')).toBeInTheCustomElementRegistry(
    'slab-wizard',
  );

  await expect(
    page.locator('slab-wizard-panel'),
  ).toBeInTheCustomElementRegistry('slab-wizard-panel');
});

test(
  'shows only the panel at `step`, and keeps `step` to a panel that exists',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-wizard step="2">
          <slab-wizard-panel label="One">One</slab-wizard-panel>
          <slab-wizard-panel label="Two">Two</slab-wizard-panel>
          <slab-wizard-panel label="Three">Three</slab-wizard-panel>
        </slab-wizard>`,
    );

    const host = page.locator('slab-wizard');

    expect(await getShown(page)).toStrictEqual(['Two']);
    await expect(page.getByText('One', { exact: true })).toBeHidden();

    await setAttribute(host, 'step', '9');
    await expect(host).toHaveJSProperty('step', 3);
    expect(await getShown(page)).toStrictEqual(['Three']);

    await setAttribute(host, 'step', '0');
    await expect(host).toHaveJSProperty('step', 1);

    await setAttribute(host, 'step', 'two');
    await expect(host).toHaveJSProperty('step', 1);
    expect(await getShown(page)).toStrictEqual(['One']);
  },
);

test(
  'leaves `step` alone while it has no panels',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-wizard step="3"></slab-wizard>`);

    const host = page.locator('slab-wizard');

    await expect(host).toHaveJSProperty('step', 3);
    await expect(host).toHaveJSProperty('panels', []);

    expect(
      await host.evaluate<boolean[], void, Wizard>((element) => {
        return [element.checkValidity(), element.reportValidity()];
      }),
    ).toStrictEqual([true, true]);
  },
);

test(
  'shows a panel added later',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-wizard step="2">
          <slab-wizard-panel label="One">One</slab-wizard-panel>
        </slab-wizard>`,
    );

    const host = page.locator('slab-wizard');

    await expect(host).toHaveJSProperty('step', 1);

    await host.evaluate((element) => {
      const panel = document.createElement('slab-wizard-panel');
      panel.label = 'Two';
      element.append(panel);
    });

    await expect(host).toHaveJSProperty('step', 1);
    expect(await getShown(page)).toStrictEqual(['One']);

    await host.evaluate<void, void, Wizard>((element) => {
      element.step = 2;
    });

    expect(await getShown(page)).toStrictEqual(['Two']);
  },
);

test(
  'moves with `next()` and `previous()` without checking fields or dispatching "change"',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-wizard>
          <slab-wizard-panel label="One">
            <input aria-label="Name" required />
          </slab-wizard-panel>
          <slab-wizard-panel label="Two">Two</slab-wizard-panel>
        </slab-wizard>`,
    );

    const host = page.locator('slab-wizard');

    await expect(host).not.toDispatchEvents(
      () => callMethod(host, 'next'),
      [{ type: 'change' }],
    );

    await expect(host).toHaveJSProperty('step', 2);
    await callMethod(host, 'next');
    await expect(host).toHaveJSProperty('step', 2);

    await expect(host).not.toDispatchEvents(
      () => callMethod(host, 'previous'),
      [{ type: 'change' }],
    );

    await expect(host).toHaveJSProperty('step', 1);
    await callMethod(host, 'previous');
    await expect(host).toHaveJSProperty('step', 1);
  },
);

test(
  'checks the current panel’s fields with `checkValidity()` and `reportValidity()`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-wizard>
          <slab-wizard-panel label="One">
            <input aria-label="Name" required />
            <input aria-label="Email" type="email" value="nope" />
            <input aria-label="Disabled" required disabled />
          </slab-wizard-panel>
          <slab-wizard-panel label="Two">
            <input aria-label="Later" required />
          </slab-wizard-panel>
        </slab-wizard>`,
    );

    const host = page.locator('slab-wizard');

    const invalid = await host.evaluate<string[], void, Wizard>((element) => {
      const targets: string[] = [];

      element.addEventListener(
        'invalid',
        (event) => {
          targets.push((event.target as HTMLElement).ariaLabel ?? '');
        },
        { capture: true },
      );

      element.checkValidity();

      return targets;
    });

    expect(invalid).toStrictEqual(['Name', 'Email']);
    await expect(page.locator('body')).toBeFocused();

    expect(
      await host.evaluate<boolean, void, Wizard>((element) => {
        return element.reportValidity();
      }),
    ).toBe(false);

    await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused();

    await page.getByRole('textbox', { name: 'Name' }).fill('Ada');
    await page.getByRole('textbox', { name: 'Email' }).fill('ada@example.com');

    expect(
      await host.evaluate<boolean[], void, Wizard>((element) => {
        return [element.checkValidity(), element.reportValidity()];
      }),
    ).toStrictEqual([true, true]);
  },
);

test(
  'shows the message of every invalid Slab control it reports',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-wizard>
          <slab-wizard-panel label="One">
            <slab-text-field label="First" required></slab-text-field>
            <slab-text-field label="Second" required></slab-text-field>
          </slab-wizard-panel>
        </slab-wizard>`,
    );

    await page
      .locator('slab-wizard')
      .evaluate<boolean, void, Wizard>((element) => element.reportValidity());

    const fields = page.locator('slab-text-field');

    await expect(fields.nth(0)).toMatchAriaSnapshot(`
      - text: First
      - textbox "First" [invalid]
      - text: /.+/
    `);

    expect(
      await fields.evaluateAll((elements) => {
        return elements.map((element) => element.matches(':state(error)'));
      }),
    ).toStrictEqual([true, true]);

    await expect(page.getByRole('textbox', { name: 'First' })).toBeFocused();
  },
);

test(
  'keeps its Steps on its own step',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-wizard step="2">
          <slab-steps slot="steps" label="Sign up">
            <slab-steps-step>One</slab-steps-step>
            <slab-steps-step>Two</slab-steps-step>
          </slab-steps>
          <slab-wizard-panel label="One">One</slab-wizard-panel>
          <slab-wizard-panel label="Two">Two</slab-wizard-panel>
        </slab-wizard>`,
    );

    const steps = page.locator('slab-steps');

    await expect(steps).toHaveJSProperty('step', 2);
    await setAttribute(page.locator('slab-wizard'), 'step', '1');
    await expect(steps).toHaveJSProperty('step', 1);
  },
);

test(
  'leaves "change" from its fields alone',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-wizard>
          <slab-steps slot="steps" label="Sign up" navigable>
            <slab-steps-step>One</slab-steps-step>
          </slab-steps>
          <slab-wizard-panel label="One">
            <input aria-label="Name" />
          </slab-wizard-panel>
        </slab-wizard>`,
    );

    const host = page.locator('slab-wizard');

    await expect(host).toDispatchEvents(async () => {
      await page.getByRole('textbox').fill('Ada');
      await page.getByRole('textbox').blur();
    }, [{ type: 'change', bubbles: true, composed: false }]);

    await host.evaluate((element) => {
      element.querySelector('slab-steps')?.remove();
    });

    await expect(host).toDispatchEvents(async () => {
      await page.getByRole('textbox').fill('Grace');
      await page.getByRole('textbox').blur();
    }, [{ type: 'change', bubbles: true, composed: false }]);
  },
);

test(
  'sets `noValidate` on its form while it’s in it',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-wizard>
            <slab-wizard-panel label="One">One</slab-wizard-panel>
          </slab-wizard>
        </form>`,
    );

    const form = page.locator('form');

    await expect(form).toHaveJSProperty('noValidate', true);

    await form.evaluate((element) => {
      element.querySelector('slab-wizard')?.remove();
    });

    await expect(form).toHaveJSProperty('noValidate', false);
  },
);

test(
  'takes its form’s `noValidate` back after a Form resets it',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-form>
          <slab-wizard>
            <slab-wizard-panel label="One">One</slab-wizard-panel>
            <slab-wizard-panel label="Two">Two</slab-wizard-panel>
          </slab-wizard>
        </slab-form>`,
    );

    await page
      .locator('slab-wizard')
      .evaluate<void, void, Wizard>((element) => {
        element.step = 2;
      });

    await expect(page.locator('form')).toHaveJSProperty('noValidate', true);
  },
);

test('is extensible', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-wizard>
        <slab-wizard-panel label="One">One</slab-wizard-panel>
      </slab-wizard>`,
  );

  await expect(page.locator('slab-wizard')).toBeExtensible();
});

test(
  'counts a panel whose definition loads after it',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-wizard>
          <slab-wizard-panel label="One">One</slab-wizard-panel>
        </slab-wizard>`,
    );

    const host = page.locator('slab-wizard');

    await host.evaluate((element) => {
      const panel = document.createElement('later-wizard-panel');
      panel.setAttribute('label', 'Two');
      element.append(panel);
    });

    await expect(page.getByRole('button', { name: 'Next' })).toHaveCount(0);

    await host.evaluate((element) => {
      const WizardPanel = customElements.get('slab-wizard-panel');

      if (WizardPanel) {
        customElements.define(
          'later-wizard-panel',
          class extends WizardPanel {},
        );
      }

      // A panel of another Wizard's, inside this one, isn't one of its own.
      const other = document.createElement('slab-wizard-panel');
      other.setAttribute('label', 'Other');
      element.querySelector('slab-wizard-panel')?.append(other);
    });

    await expect(page.getByRole('button', { name: 'Next' })).toBeVisible();
  },
);

test(
  'sets up the form it is moved into',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<form>
            <slab-wizard label="Label"
              ><slab-wizard-panel label="One"
                >One</slab-wizard-panel
              ></slab-wizard
            >
          </form>
          <form></form>`,
    );

    const forms = page.locator('form');

    await expect(forms.nth(0)).toHaveJSProperty('noValidate', true);

    await page.locator('slab-wizard').evaluate((element) => {
      document.querySelectorAll('form').item(1).append(element);
    });

    await expect(forms.nth(0)).toHaveJSProperty('noValidate', false);
    await expect(forms.nth(1)).toHaveJSProperty('noValidate', true);
  },
);
