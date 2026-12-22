import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Form from './form.js';
import type MonthField from './month-field.js';

test('has a `form` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-month-field label="Label"></slab-month-field>
      </form>
    `,
  );

  const hasForm = await page.locator('slab-month-field').evaluate((element) => {
    return 'form' in element && element.form instanceof HTMLFormElement;
  });

  expect(hasForm).toBe(true);
});

test('has form data', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-month-field
          label="Label"
          name="name"
          value="2026-09"
        ></slab-month-field>
      </form>
    `,
  );

  await expect(page.locator('form')).toHaveFormData('name', '2026-09');
});

test(
  'has no form data when disabled',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-month-field
            label="Label"
            name="name"
            value="2026-09"
            disabled
          ></slab-month-field>
        </form>
      `,
    );

    await expect(page.locator('form')).toHaveFormData('name', null);
  },
);

test(
  'has no form data when it has no `name`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-month-field label="Label" value="2026-09"></slab-month-field>
        </form>
      `,
    );

    await expect(page.locator('form')).toHaveFormData('name', null);
  },
);

// The input throws away anything that isn't "yyyy-mm-dd", so the host does
// too rather than submitting it.
test(
  'drops a value that is not a date',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-month-field
            label="Label"
            name="name"
            value="09/28/2026"
          ></slab-month-field>
        </form>
      `,
    );

    const host = page.locator('slab-month-field');

    await expect(host).toHaveJSProperty('value', '');
    await expect(page.locator('form')).toHaveFormData('name', '');

    // Shaped like one, but not one.
    await setProperty(host, 'value', '2026-13');
    await expect(host).toHaveJSProperty('value', '');

    await setProperty(host, 'value', '0000-01');
    await expect(host).toHaveJSProperty('value', '');

    // Past September 275760, the last month a native month input has.
    await setProperty(host, 'value', '275760-09');
    await expect(host).toHaveJSProperty('value', '275760-09');

    await setProperty(host, 'value', '275760-10');
    await expect(host).toHaveJSProperty('value', '');
  },
);

test(
  'can be reset',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-month-field
            label="Label"
            value="2026-09"
            required
          ></slab-month-field>
        </form>
      `,
    );

    const host = page.locator('slab-month-field');

    await page.locator('[data-test="year"]').fill('');
    await callMethod(page.locator('form'), 'reset');

    await expect(host).toHaveJSProperty('value', '2026-09');
    await expect(host).toHaveJSProperty('validity.valid', true);

    await expect(page.locator('[data-test="month"]')).toHaveJSProperty(
      'ariaInvalid',
      'false',
    );
  },
);

test(
  'is invalid when `required` and empty',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-month-field label="Label" required></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.valueMissing', true);
  },
);

test(
  'is valid when `required` and filled',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          value="2026-09"
          required
        ></slab-month-field>`,
    );

    await expect(page.locator('slab-month-field')).toHaveJSProperty(
      'validity.valid',
      true,
    );
  },
);

// Each rule means what it means on an `<input type="month">`.
test(
  'is invalid when earlier than `min`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          min="2026-09"
          value="2026-08"
        ></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.rangeUnderflow', true);

    await expect(host).toHaveJSProperty(
      'validationMessage',
      'Choose September 2026 or later.',
    );
  },
);

test(
  'is invalid when later than `max`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          max="2026-09"
          value="2026-10"
        ></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.rangeOverflow', true);

    await expect(host).toHaveJSProperty(
      'validationMessage',
      'Choose September 2026 or earlier.',
    );
  },
);

test(
  'is invalid when it is not a `step` from `min`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          min="2026-09"
          step="3"
          value="2026-10"
        ></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.stepMismatch', true);

    // The months either side that the step allows.
    await expect(host).toHaveJSProperty(
      'validationMessage',
      'Choose September 2026 or December 2026.',
    );
  },
);

test(
  'names only the month below when the one above is past `max`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          max="2026-11"
          min="2026-09"
          step="3"
          value="2026-10"
        ></slab-month-field>`,
    );

    await expect(page.locator('slab-month-field')).toHaveJSProperty(
      'validationMessage',
      'Choose September 2026.',
    );
  },
);

test(
  'counts its `step` from January 1970 when it has no `min` or `value` attribute',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-month-field label="Label" step="12"></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await setProperty(host, 'value', '2026-01');
    await expect(host).toHaveJSProperty('validity.valid', true);

    await setProperty(host, 'value', '2026-02');
    await expect(host).toHaveJSProperty('validity.stepMismatch', true);
  },
);

test(
  'counts its `step` from its `value` attribute when it has no `min`',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          step="2"
          value="2026-10"
        ></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await expect(host).toHaveJSProperty('validity.valid', true);

    await setProperty(host, 'value', '2026-11');

    await expect(host).toHaveJSProperty(
      'validationMessage',
      'Choose October 2026 or December 2026.',
    );
  },
);

test(
  'is valid when it is a `step` from `min`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          min="2026-09"
          step="3"
          value="2026-12"
        ></slab-month-field>`,
    );

    await expect(page.locator('slab-month-field')).toHaveJSProperty(
      'validity.valid',
      true,
    );
  },
);

test(
  'reports its validity',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-month-field label="Label" required></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await callMethod(host, 'reportValidity');

    await expect(page.locator('[data-test="month"]')).toHaveJSProperty(
      'ariaInvalid',
      'true',
    );

    expect(
      await host.evaluate((element) => element.matches(':state(error)')),
    ).toBe(true);
  },
);

test(
  'checks its validity without reporting it',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-month-field label="Label" required></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await callMethod(host, 'checkValidity');

    await expect(page.locator('[data-test="month"]')).toHaveJSProperty(
      'ariaInvalid',
      'false',
    );
  },
);

test(
  'clears its validity feedback without changing its validity',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-month-field label="Label" required></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await callMethod(host, 'reportValidity');
    await callMethod(host, 'resetValidityFeedback');

    await expect(page.locator('[data-test="month"]')).toHaveJSProperty(
      'ariaInvalid',
      'false',
    );

    await expect(host).toHaveJSProperty('validity.valid', false);
  },
);

test(
  'takes a custom validity message',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-month-field label="Label"></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await host.evaluate<void, void, MonthField>((element) => {
      element.setCustomValidity('Message');
    });

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.customError', true);

    await callMethod(host, 'reportValidity');

    await expect(page.locator('[data-test="validity-message"]')).toHaveText(
      'Message',
    );
  },
);

test(
  'shows a custom validity message as text, not HTML',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-month-field label="Label"></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');
    const validityMessage = page.locator('[data-test="validity-message"]');

    await callMethod(host, 'setCustomValidity', '<b>Message</b>');
    await callMethod(host, 'reportValidity');

    await expect(validityMessage).toHaveText('<b>Message</b>');
    await expect(validityMessage.locator('b')).toHaveCount(0);
  },
);

test(
  'gives its validity back when a custom message is cleared',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-month-field label="Label"></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await host.evaluate<void, void, MonthField>((element) => {
      element.setCustomValidity('Message');
      element.setCustomValidity('');
    });

    await expect(host).toHaveJSProperty('validity.valid', true);
  },
);

test(
  'takes a validity of its own',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-month-field label="Label"></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await host.evaluate<void, void, MonthField>((element) => {
      element.setValidity({ rangeOverflow: true }, 'Message');
    });

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.rangeOverflow', true);

    await callMethod(host, 'reportValidity');

    await expect(page.locator('[data-test="validity-message"]')).toHaveText(
      'Message',
    );
  },
);

test(
  'stops mirroring the input once a validity of its own is set',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-month-field label="Label" required></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    await host.evaluate<void, void, MonthField>((element) => {
      element.setValidity({});
    });

    // `required` and empty, so the input says invalid. The consumer said
    // otherwise, and they own it from here.
    await page.locator('[data-test="month"]').selectOption('9');
    await page.locator('[data-test="year"]').fill('2026');
    await page.locator('[data-test="year"]').fill('');

    await expect(host).toHaveJSProperty('validity.valid', true);
  },
);

test('restores its state', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-month-field label="Label" name="name"></slab-month-field>
      </form>
    `,
  );

  const host = page.locator('slab-month-field');

  // Browsers call this when restoring a page from history or autofilling.
  // Neither is practical in a test.
  await host.evaluate<void, void, MonthField>((element) => {
    element.formStateRestoreCallback('2026-09');
  });

  await expect(host).toHaveJSProperty('value', '2026-09');

  await host.evaluate<void, void, MonthField>((element) => {
    element.formStateRestoreCallback(null);
  });

  await expect(host).toHaveJSProperty('value', '');
});

test(
  'is disabled by its fieldset',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <fieldset>
            <slab-month-field
              label="Label"
              name="name"
              value="2026-09"
            ></slab-month-field>
          </fieldset>
        </form>
      `,
    );

    const host = page.locator('slab-month-field');

    // The browser calls `formDisabledCallback()` for us.
    await setProperty(page.locator('fieldset'), 'disabled', true);

    expect(
      await host.evaluate((element) => element.matches(':state(disabled)')),
    ).toBe(true);

    await expect(page.locator('form')).toHaveFormData('name', null);
  },
);

test(
  'focuses itself when its form is submitted and it is the first invalid one',
  { tag: '@forms' },
  async ({ addEventListener, callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-month-field label="Label" required></slab-month-field>
        </form>
      `,
    );

    const form = page.locator('form');

    // Otherwise the form navigates and takes the page with it.
    await addEventListener(form, 'submit', { preventDefault: true });
    await callMethod(form, 'requestSubmit');

    await expect(page.locator('[data-test="month"]')).toBeFocused();
  },
);

test(
  'resets to empty when it has no `value` attribute',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-month-field label="Label"></slab-month-field>
        </form>
      `,
    );

    await page.locator('[data-test="month"]').selectOption('9');
    await page.locator('[data-test="year"]').fill('2026');
    await callMethod(page.locator('form'), 'reset');

    // No `value` attribute, so the default it resets to is empty.
    await expect(page.locator('slab-month-field')).toHaveJSProperty(
      'value',
      '',
    );
  },
);

test(
  "doesn't report its validity when its Form's is only checked",
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-form>
          <slab-month-field label="Label" required></slab-month-field>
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
              'slab-month-field',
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
          <slab-month-field label="Label"></slab-month-field>
        </form>`,
    );

    const host = page.locator('slab-month-field');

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
            <slab-month-field label="Label"></slab-month-field>
          </fieldset>
        </form>`,
    );

    const host = page.locator('slab-month-field');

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
          <slab-month-field label="Label" required></slab-month-field>
        </form>`,
    );

    const host = page.locator('slab-month-field');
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
  "has no validity message while it's disabled",
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-month-field label="Label" disabled required></slab-month-field>
        </form>`,
    );

    const host = page.locator('slab-month-field');

    // A disabled control isn't validated, so the browser gives it no message.
    await expect(host).toHaveJSProperty('willValidate', false);
    await expect(host).toHaveJSProperty('validationMessage', '');
  },
);

test(
  'is current inside its "input" and "change" listeners',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-month-field
            label="Label"
            name="name"
            required
          ></slab-month-field>
        </form>
      `,
    );

    // What a listener reads while each event is dispatched, beside what's
    // there once everything has settled. A native control's are the same.
    await page.locator('slab-month-field').evaluate((element) => {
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

    const year = page.locator('[data-test="year"]');

    await page.locator('[data-test="month"]').selectOption('9');
    await year.pressSequentially('2026');
    await year.blur();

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
          <slab-month-field
            label="Label"
            name="name"
            required
          ></slab-month-field>
        </form>
      `,
    );

    // What's read straight after the property is set, beside what's there
    // once it has updated. A native control's are the same.
    const { after, before } = await page
      .locator('slab-month-field')
      .evaluate(async (element) => {
        const host = element as HTMLElement & { validity: ValidityState };

        const read = () => {
          return JSON.stringify({
            data: [...new FormData(host.closest('form') ?? undefined)],
            valid: host.validity.valid,
          });
        };

        (element as unknown as Record<string, unknown>).value = '2026-09';

        const before = read();

        await new Promise((resolve) => setTimeout(resolve, 100));

        return { after: read(), before };
      });

    expect(before).toBe(after);
  },
);

test(
  'has a `defaultValue` that is its `value` attribute',
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-month-field label="Label"></slab-month-field>
        </form>
      `,
    );

    const host = page.locator('slab-month-field');

    await expect(host).toHaveJSProperty('defaultValue', '');

    await setProperty(host, 'defaultValue', '2026-11');
    await expect(host).toHaveAttribute('value', '2026-11');
    await expect(host).toHaveJSProperty('value', '2026-11');

    await setProperty(host, 'value', '2026-12');
    await expect(host).toHaveJSProperty('defaultValue', '2026-11');

    await callMethod(page.locator('form'), 'reset');
    await expect(host).toHaveJSProperty('value', '2026-11');
  },
);

test('has a `labels` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <label for="control" id="for">For</label>

      <label id="around">
        Around
        <slab-month-field id="control" label="Label"></slab-month-field>
      </label>
    `,
  );

  const ids = await page
    .locator('slab-month-field')
    .evaluate((element: MonthField) =>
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
          <slab-month-field custom-validity="Taken" label="Label">
          </slab-month-field>
        </form>
      `,
    );

    const host = page.locator('slab-month-field');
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
          <slab-month-field label="Label">
            <span slot="validity-message">Pick another</span>
          </slab-month-field>
        </form>
      `,
    );

    const host = page.locator('slab-month-field');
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
          <slab-month-field label="Label"></slab-month-field>
        </form>
      `,
    );

    const host = page.locator('slab-month-field');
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
