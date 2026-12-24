import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Form from './form.js';
import type RadioGroup from './radio-group.js';
import restoreState from './playwright/restore-state.js';

test('has a `form` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-radio-group label="Label">
          <slab-radio-group-radio label="One"></slab-radio-group-radio>

          <slab-radio-group-radio label="Two"></slab-radio-group-radio>
        </slab-radio-group>
      </form>
    `,
  );

  const host = page.locator('slab-radio-group');

  const hasForm = await host.evaluate((element) => {
    return 'form' in element && element.form instanceof HTMLFormElement;
  });

  expect(hasForm).toBe(true);
});

test(
  'can be reset',
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio
              label="One"
              checked
            ></slab-radio-group-radio>

            <slab-radio-group-radio label="Two"></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');
    const form = page.locator('form');
    const radios = page.getByRole('radio');

    await setProperty(radios.nth(0), 'checked', false);
    await callMethod(form, 'reset');

    await expect(radios.nth(0)).toHaveJSProperty('checked', true);
    await expect(host).toHaveJSProperty('validity.valid', true);
  },
);

test(
  'has form data when a radio is checked',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" name="name">
            <slab-radio-group-radio
              label="One"
              value="one"
              checked
            ></slab-radio-group-radio>

            <slab-radio-group-radio
              label="Two"
              value="two"
            ></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const form = page.locator('form');

    await expect(form).toHaveFormData('name', 'one');
  },
);

test(
  'has no form data when no radio is checked',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" name="name">
            <slab-radio-group-radio
              label="One"
              value="one"
            ></slab-radio-group-radio>

            <slab-radio-group-radio
              label="Two"
              value="two"
            ></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const form = page.locator('form');

    await expect(form).toHaveFormData('name', null);
  },
);

test(
  'has no form data when its checked radio is disabled',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" name="name">
            <slab-radio-group-radio
              label="One"
              value="one"
              checked
              disabled
            ></slab-radio-group-radio>

            <slab-radio-group-radio
              label="Two"
              value="two"
            ></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const form = page.locator('form');

    await expect(form).toHaveFormData('name', null);
  },
);

test(
  'has no form data when it has no name and a radio is checked',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" value="value">
            <slab-radio-group-radio
              label="One"
              value="one"
              checked
            ></slab-radio-group-radio>

            <slab-radio-group-radio
              label="Two"
              value="two"
            ></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const form = page.locator('form');

    await expect(form).toHaveFormData('name', null);
  },
);

test(
  'has no form data when disabled',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" name="name" disabled>
            <slab-radio-group-radio
              label="One"
              value="one"
            ></slab-radio-group-radio>

            <slab-radio-group-radio
              label="Two"
              value="two"
              checked
            ></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const form = page.locator('form');

    await expect(form).toHaveFormData('name', null);
  },
);

test(
  'is valid when required and a radio is checked',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio label="One"></slab-radio-group-radio>

            <slab-radio-group-radio
              label="Two"
              checked
            ></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');

    await expect(host).not.toDispatchEvents(async () => {
      await callMethod(host, 'checkValidity');
      await callMethod(host, 'reportValidity');
    }, [{ type: 'invalid' }]);

    await expect(host).toHaveJSProperty('validity.valid', true);
    await expect(host).toHaveJSProperty('validity.valueMissing', false);

    expect(await callMethod(host, 'checkValidity')).toBe(true);
    expect(await callMethod(host, 'reportValidity')).toBe(true);
  },
);

test(
  'is valid when not required and no radio is checked',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label">
            <slab-radio-group-radio label="One"></slab-radio-group-radio>

            <slab-radio-group-radio label="Two"></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');

    await expect(host).not.toDispatchEvents(async () => {
      await callMethod(host, 'checkValidity');
      await callMethod(host, 'reportValidity');
    }, [{ type: 'invalid' }]);

    await expect(host).toHaveJSProperty('validity.valid', true);
    await expect(host).toHaveJSProperty('validity.valueMissing', false);

    expect(await callMethod(host, 'checkValidity')).toBe(true);
    expect(await callMethod(host, 'reportValidity')).toBe(true);
  },
);

test(
  'is valid when required and made not required programmatically and no radio is checked',
  { tag: '@forms' },
  async ({ callMethod, render, page, removeAttribute }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio label="One"></slab-radio-group-radio>

            <slab-radio-group-radio label="Two"></slab-radio-group-radio
          ></slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');

    await removeAttribute(host, 'required');

    await expect(host).not.toDispatchEvents(async () => {
      await callMethod(host, 'checkValidity');
      await callMethod(host, 'reportValidity');
    }, [{ type: 'invalid' }]);

    await expect(host).toHaveJSProperty('validity.valid', true);
    await expect(host).toHaveJSProperty('validity.valueMissing', false);

    expect(await callMethod(host, 'checkValidity')).toBe(true);
    expect(await callMethod(host, 'reportValidity')).toBe(true);
  },
);

test(
  'is valid on submit when required and a radio is checked',
  { tag: '@forms' },
  async ({ addEventListener, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio
              label="One"
              checked
            ></slab-radio-group-radio>

            <slab-radio-group-radio label="Two"></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');
    const form = page.locator('form');
    const radios = page.getByRole('radio');

    await addEventListener(form, 'submit', {
      preventDefault: true,
    });

    await expect(host).not.toDispatchEvents(
      async () => radios.nth(0).press('Enter'),
      [{ type: 'invalid' }],
    );

    await expect(host).toHaveJSProperty('validity.valid', true);
    await expect(host).toHaveJSProperty('validity.valueMissing', false);
  },
);

test(
  'is invalid when an enabled and checked radio is disabled programmatically',
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio
              label="One"
              checked
            ></slab-radio-group-radio>

            <slab-radio-group-radio label="Two"></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');
    const radios = page.locator('slab-radio-group-radio');

    await setProperty(radios.nth(0), 'disabled', true);

    await expect(host).toDispatchEvents(
      () => callMethod(host, 'reportValidity'),
      [{ type: 'invalid' }],
    );

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.valueMissing', true);

    expect(await callMethod(host, 'checkValidity')).toBe(false);
    expect(await callMethod(host, 'reportValidity')).toBe(false);
  },
);

test(
  'is invalid when required and no radio is checked',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio
              label="One"
              value="one"
            ></slab-radio-group-radio>

            <slab-radio-group-radio
              label="Two"
              value="two"
            ></slab-radio-group-radio
          ></slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');

    await expect(host).toDispatchEvents(
      () => callMethod(host, 'reportValidity'),
      [{ type: 'invalid' }],
    );

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.valueMissing', true);

    expect(await callMethod(host, 'checkValidity')).toBe(false);
    expect(await callMethod(host, 'reportValidity')).toBe(false);
  },
);

test(
  'is invalid when required and a radio is unchecked programmatically',
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio
              label="One"
              checked
            ></slab-radio-group-radio>

            <slab-radio-group-radio label="Two"></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');
    const radios = page.getByRole('radio');

    await setProperty(radios.nth(0), 'checked', false);

    await expect(host).toDispatchEvents(
      () => callMethod(host, 'reportValidity'),
      [{ type: 'invalid' }],
    );

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.valueMissing', true);

    expect(await callMethod(host, 'checkValidity')).toBe(false);
    expect(await callMethod(host, 'reportValidity')).toBe(false);
  },
);

test(
  'is invalid on submit when required and no radio is checked',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio
              label="One"
              value="one"
            ></slab-radio-group-radio>

            <slab-radio-group-radio
              label="Two"
              value="two"
            ></slab-radio-group-radio
          ></slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');
    const radios = page.getByRole('radio');

    await expect(host).toDispatchEvents(
      () => radios.nth(0).press('Enter'),
      [
        {
          type: 'invalid',
        },
      ],
    );

    await expect(radios.nth(0)).toBeFocused();
    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.valueMissing', true);
  },
);

test(
  'submits its form on Enter',
  { tag: '@forms' },
  async ({ addEventListener, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label">
            <slab-radio-group-radio label="One"></slab-radio-group-radio>

            <slab-radio-group-radio label="Two"></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const form = page.locator('form');
    const radios = page.getByRole('radio');

    await addEventListener(form, 'submit', {
      preventDefault: true,
    });

    await expect(form).toDispatchEvents(
      () => radios.nth(0).press('Enter'),
      [{ type: 'submit' }],
    );
  },
);

test(
  'updates its validity on blur',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio label="One"></slab-radio-group-radio>

            <slab-radio-group-radio label="Two"></slab-radio-group-radio>
          </slab-radio-group>
        </form>

        <button>Button</button>
      `,
    );

    const host = page.locator('slab-radio-group');
    const validityMessage = page.locator('[data-test="validity-message"]');

    // Onto the Radio Group.
    await page.keyboard.press('Tab');

    // Focus has to leave the group for it to blur, and it's moved off
    // programmatically because no Tab does it everywhere: tabbing past the last
    // focusable element moves focus to the body in Chromium but leaves it where
    // it is in Firefox, and WebKit on macOS doesn't Tab to a button at all
    // unless full keyboard access is on.
    await page.getByRole('button').focus();

    await expect(page.getByRole('button')).toBeFocused();

    await callMethod(host, 'setCustomValidity', 'message');

    await expect(validityMessage).toHaveText('message', {
      useInnerText: true,
    });
  },
);

test(
  'supports `setCustomValidity()`',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio label="One"></slab-radio-group-radio>

            <slab-radio-group-radio label="Two"></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');
    const validityMessage = page.locator('[data-test="validity-message"]');

    await test.step('with message', async () => {
      await callMethod(host, 'setCustomValidity', 'message');
      await callMethod(host, 'reportValidity');

      await expect(host).toHaveJSProperty('validity.customError', true);

      await expect(validityMessage).toHaveText('message', {
        useInnerText: true,
      });
    });

    await test.step('without message', async () => {
      await callMethod(host, 'setCustomValidity', '');
      await callMethod(host, 'reportValidity');

      await expect(host).toHaveJSProperty('validity.customError', false);

      // Still required, so the browser's own message takes its place.
      await expect(host).toHaveJSProperty('validity.valueMissing', true);
      await expect(validityMessage).toBeVisible();

      await expect(validityMessage).not.toHaveText('message', {
        useInnerText: true,
      });
    });
  },
);

test(
  'shows a custom validity message as text, not HTML',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio label="One"></slab-radio-group-radio>

            <slab-radio-group-radio label="Two"></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');
    const validityMessage = page.locator('[data-test="validity-message"]');

    await callMethod(host, 'setCustomValidity', '<b>Message</b>');
    await callMethod(host, 'reportValidity');

    await expect(validityMessage).toHaveText('<b>Message</b>');
    await expect(validityMessage.locator('b')).toHaveCount(0);
  },
);

test(
  'supports `setValidity()`',
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio
              label="One"
              checked
            ></slab-radio-group-radio>

            <slab-radio-group-radio label="Two"></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');
    const validityMessage = page.locator('[data-test="validity-message"]');
    const radios = page.locator('slab-radio-group-radio');

    await callMethod(host, 'setValidity', { customError: true }, 'message');
    await setProperty(radios.nth(0), 'checked', false);
    await callMethod(host, 'reportValidity');

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.customError', true);

    await expect(validityMessage).toHaveText('message', {
      useInnerText: true,
    });
  },
);

test(
  'supports `resetValidityFeedback()`',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio label="One"></slab-radio-group-radio>

            <slab-radio-group-radio label="Two"></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');
    const validityMessage = page.locator('[data-test="validity-message"]');

    await callMethod(host, 'setCustomValidity', 'message');
    await callMethod(host, 'reportValidity');
    await callMethod(host, 'resetValidityFeedback');

    await expect(validityMessage).toBeHidden();
  },
);

test(
  "doesn't report its validity when its Form's is only checked",
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio label="One"></slab-radio-group-radio>
          </slab-radio-group>
        </slab-form>
      `,
    );

    const isErrorAfter = (
      target: 'slab-form' | 'form',
      method: 'checkValidity' | 'reportValidity' | 'requestSubmit',
    ) => {
      return page
        .locator('slab-form')
        .evaluate<boolean, [typeof target, typeof method], Form>(
          async (slabForm, [target, method]) => {
            const form = target === 'form' ? slabForm.form : slabForm;

            const control = slabForm.querySelector(
              'slab-radio-group',
            ) as HTMLElement & {
              updateComplete: Promise<boolean>;
              resetValidityFeedback(): void;
            };

            control.resetValidityFeedback();
            await control.updateComplete;

            form[method]();
            await control.updateComplete;

            return control.matches(':state(error)');
          },
          [target, method],
        );
    };

    for (const target of ['slab-form', 'form'] as const) {
      expect(await isErrorAfter(target, 'checkValidity')).toBe(false);
      expect(await isErrorAfter(target, 'reportValidity')).toBe(true);
      expect(await isErrorAfter(target, 'requestSubmit')).toBe(true);
    }
  },
);

test(
  'is enabled again after its `disabled` is turned off',
  { tag: '@forms' },
  async ({ browserName, render, page, setProperty }) => {
    await render(
      () =>
        html`<form>
          <slab-radio-group label="Label"
            ><slab-radio-group-radio label="One"></slab-radio-group-radio
          ></slab-radio-group>
        </form>`,
    );

    const host = page.locator('slab-radio-group');

    await setProperty(host, 'disabled', true);
    await expect(host).toHaveAttribute('disabled');
    await setProperty(host, 'disabled', false);
    await expect(host).not.toHaveAttribute('disabled');

    expect(
      await host.evaluate((element) => element.matches(':state(disabled)')),
    ).toBe(false);

    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');

    expect(
      await host.evaluate((element) => element.matches(':focus-within')),
    ).toBe(true);
  },
);

test(
  'is enabled again after it and its fieldset are enabled together',
  { tag: '@forms' },
  async ({ browserName, render, page }) => {
    await render(
      () =>
        html`<form>
          <fieldset disabled>
            <slab-radio-group label="Label"
              ><slab-radio-group-radio label="One"></slab-radio-group-radio
            ></slab-radio-group>
          </fieldset>
        </form>`,
    );

    const host = page.locator('slab-radio-group');

    // In one task, so the fieldset is enabled while `disabled` is still
    // reflected and the browser calls `formDisabledCallback()` only as Lit
    // removes the attribute.
    await host.evaluate(
      async (
        element: HTMLElement & {
          disabled: boolean;
          updateComplete: Promise<boolean>;
        },
      ) => {
        element.disabled = true;
        await element.updateComplete;

        element.disabled = false;
        (element.parentElement as HTMLFieldSetElement).disabled = false;
      },
    );

    await expect(host).not.toHaveAttribute('disabled');

    expect(
      await host.evaluate((element) => element.matches(':state(disabled)')),
    ).toBe(false);

    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');

    expect(
      await host.evaluate((element) => element.matches(':focus-within')),
    ).toBe(true);
  },
);

test(
  "shows the browser's own validity message when it's given none",
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () =>
        html`<form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio label="One"></slab-radio-group-radio>
          </slab-radio-group>
        </form>`,
    );

    const host = page.locator('slab-radio-group');
    const validityMessage = page.locator('[data-test="validity-message"]');

    const getValidationMessage = () => {
      return host.evaluate(
        (element: HTMLElement & { validationMessage: string }) => {
          return element.validationMessage;
        },
      );
    };

    await expect(host).toHaveJSProperty('willValidate', true);
    await callMethod(host, 'reportValidity');

    const message = await getValidationMessage();

    // Worded by the browser, so it differs between them.
    expect(message.trim()).not.toBe('');
    await expect(validityMessage).toHaveText(message);

    await setProperty(host, 'required', false);
    expect(await getValidationMessage()).toBe('');
  },
);

test(
  'is marked invalid while it shows it is',
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio
              label="One"
              value="one"
            ></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');
    const radioGroup = page.getByRole('radiogroup');

    await expect(radioGroup).toHaveAttribute('aria-invalid', 'false');

    await callMethod(host, 'reportValidity');
    await expect(radioGroup).toHaveAttribute('aria-invalid', 'true');

    await setProperty(host, 'value', 'one');
    await expect(radioGroup).toHaveAttribute('aria-invalid', 'false');
  },
);

test(
  'is current inside its "input" and "change" listeners',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" name="name" required>
            <slab-radio-group-radio
              label="One"
              value="one"
            ></slab-radio-group-radio>

            <slab-radio-group-radio
              label="Two"
              value="two"
            ></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    // What a listener reads while each event is dispatched, beside what's
    // there once everything has settled. A native control's are the same.
    await page.locator('slab-radio-group').evaluate((element) => {
      const read = () => {
        return JSON.stringify({
          data: [...new FormData(element.closest('form') ?? undefined)],
          valid:
            'validity' in element && (element.validity as ValidityState).valid,
          value: 'value' in element && element.value,
        });
      };

      const seen: { during: string; type: string }[] = [];

      Object.assign(window, { read, seen });

      for (const type of ['input', 'change']) {
        element.addEventListener(type, () => {
          seen.push({ during: read(), type });
        });
      }
    });

    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');

    const { after, seen } = await page.evaluate(async () => {
      const { read, seen } = window as unknown as {
        read: () => string;
        seen: { during: string; type: string }[];
      };

      // Long enough for any update the events left pending.
      await new Promise((resolve) => setTimeout(resolve, 100));

      return { after: read(), seen };
    });

    expect(seen.map(({ type }) => type)).toContain('input');
    expect(seen.map(({ type }) => type)).toContain('change');

    // The last "input" and the last "change", since typing dispatches an
    // "input" a key.
    expect(seen.findLast(({ type }) => type === 'input')?.during).toBe(after);
    expect(seen.findLast(({ type }) => type === 'change')?.during).toBe(after);
  },
);

test(
  'is current as soon as its value is set from code',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" name="name" required>
            <slab-radio-group-radio
              label="One"
              value="one"
            ></slab-radio-group-radio>

            <slab-radio-group-radio
              label="Two"
              value="two"
            ></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    // What's read straight after the property is set, beside what's there
    // once it has updated. A native control's are the same.
    const { after, before } = await page
      .locator('slab-radio-group')
      .evaluate(async (element) => {
        const host = element as HTMLElement & { validity: ValidityState };

        const read = () => {
          return JSON.stringify({
            data: [...new FormData(host.closest('form') ?? undefined)],
            valid: host.validity.valid,
          });
        };

        (element as unknown as Record<string, unknown>).value = 'two';

        const before = read();

        await new Promise((resolve) => setTimeout(resolve, 100));

        return { after: read(), before };
      });

    expect(before).toBe(after);
  },
);

test(
  'is current as soon as a Radio is checked is set from code',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label" name="name" required>
            <slab-radio-group-radio
              label="One"
              value="one"
            ></slab-radio-group-radio>

            <slab-radio-group-radio
              label="Two"
              value="two"
            ></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    // What's read straight after the property is set, beside what's there
    // once it has updated. A native control's are the same.
    const { after, before } = await page
      .locator('slab-radio-group-radio >> nth=1')
      .evaluate(async (element) => {
        const host = element.closest('slab-radio-group') as HTMLElement & {
          validity: ValidityState;
        };

        const read = () => {
          return JSON.stringify({
            data: [...new FormData(host.closest('form') ?? undefined)],
            valid: host.validity.valid,
          });
        };

        (element as unknown as Record<string, unknown>).checked = true;

        const before = read();

        await new Promise((resolve) => setTimeout(resolve, 100));

        return { after: read(), before };
      });

    expect(before).toBe(after);
  },
);

test(
  'has Radios with a `defaultChecked` that is their `checked` attribute',
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label">
            <slab-radio-group-radio label="One"></slab-radio-group-radio>
            <slab-radio-group-radio label="Two"></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group-radio').last();

    await expect(host).toHaveJSProperty('defaultChecked', false);

    await setProperty(host, 'defaultChecked', true);
    await expect(host).toHaveAttribute('checked');
    await expect(host).toHaveJSProperty('checked', true);

    await setProperty(host, 'checked', false);
    await expect(host).toHaveJSProperty('defaultChecked', true);

    await callMethod(page.locator('form'), 'reset');
    await expect(host).toHaveJSProperty('checked', true);

    await setProperty(host, 'defaultChecked', false);
    await expect(host).not.toHaveAttribute('checked');
  },
);

test('has a `labels` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <label for="control" id="for">For</label>

      <label id="around">
        Around
        <slab-radio-group id="control" label="Label">
          <slab-radio-group-radio label="One"></slab-radio-group-radio>

          <slab-radio-group-radio label="Two"></slab-radio-group-radio>
        </slab-radio-group>
      </label>
    `,
  );

  const ids = await page
    .locator('slab-radio-group')
    .evaluate((element: RadioGroup) =>
      [...element.labels].map((label) => (label as HTMLLabelElement).id),
    );

  expect(ids).toStrictEqual(['for', 'around']);
});

test(
  'supports `custom-validity`',
  { tag: '@forms' },
  async ({ removeAttribute, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group custom-validity="Taken" label="Label">
            <slab-radio-group-radio label="One"></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');
    const validityMessage = host.locator('[data-test="validity-message"]');

    await test.step('set', async () => {
      await expect(host).toHaveJSProperty('validity.customError', true);
      await expect(host).toHaveJSProperty('validationMessage', 'Taken');

      // Without its validity being reported first.
      await expect(validityMessage).toHaveText('Taken', {
        useInnerText: true,
      });
    });

    await test.step('removed', async () => {
      await removeAttribute(host, 'custom-validity');

      await expect(host).toHaveJSProperty('validity.valid', true);
      await expect(validityMessage).toBeHidden();
    });
  },
);

test(
  'has a `validity-message` slot',
  { tag: '@forms' },
  async ({ render, page, setAttribute }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label">
            <slab-radio-group-radio label="One"></slab-radio-group-radio>
            <span slot="validity-message">Pick another</span>
          </slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');
    const message = page.getByText('Pick another');

    // Only while it's invalid and its validity message shows.
    await expect(message).toBeHidden();

    await setAttribute(host, 'custom-validity', 'Taken');

    await expect(message).toBeVisible();
    await expect(host).toHaveJSProperty('validationMessage', 'Taken');
  },
);

test(
  'leaves the validity message unshown when "invalid" is cancelled',
  { tag: '@forms' },
  async ({ addEventListener, callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-radio-group label="Label">
            <slab-radio-group-radio label="One"></slab-radio-group-radio>
          </slab-radio-group>
        </form>
      `,
    );

    const host = page.locator('slab-radio-group');
    const validityMessage = host.locator('[data-test="validity-message"]');

    await callMethod(host, 'setCustomValidity', 'Taken');
    await addEventListener(host, 'invalid', { preventDefault: true });

    await test.step('reportValidity()', async () => {
      await callMethod(host, 'reportValidity');

      await expect(validityMessage).toBeHidden();
    });

    await test.step('submit', async () => {
      await page.locator('form').evaluate((form: HTMLFormElement) => {
        form.requestSubmit();
      });

      await expect(validityMessage).toBeHidden();
      await expect(host).not.toBeFocused();
    });
  },
);

test(
  'restores the Radio that was checked',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-radio-group label="Label" name="name"
          ><slab-radio-group-radio
            checked
            label="One"
            value="one"
          ></slab-radio-group-radio
          ><slab-radio-group-radio
            label="Two"
            value="two"
          ></slab-radio-group-radio
        ></slab-radio-group>`,
    );

    const host = page.locator('slab-radio-group');

    await restoreState(host, { value: 'two' });
    await expect(host).toHaveJSProperty('value', 'two');

    await expect(page.getByRole('radio', { name: 'Two' })).toBeChecked();

    // There's nothing to restore, such as when it was disabled.
    await host.evaluate((element: RadioGroup) => {
      element.formStateRestoreCallback(null);
    });

    await expect(host).toHaveJSProperty('value', '');
  },
);

test(
  'stops showing that it is invalid when its form resets',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-radio-group label="Label" required>
            <slab-radio-group-radio
              label="One"
              value="one"
            ></slab-radio-group-radio>
          </slab-radio-group>
        </form>`,
    );

    const host = page.locator('slab-radio-group');

    const isShowingError = () =>
      host.evaluate((element) => element.matches(':state(error)'));

    await callMethod(host, 'reportValidity');
    await expect.poll(isShowingError).toBe(true);

    await callMethod(page.locator('form'), 'reset');
    await expect.poll(isShowingError).toBe(false);
    await expect(host).toHaveJSProperty('validity.valid', false);
  },
);
