import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Form from './form.js';
import type DateTimeField from './date-time-field.js';

test('has a `form` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-date-time-field label="Label"></slab-date-time-field>
      </form>
    `,
  );

  const hasForm = await page
    .locator('slab-date-time-field')
    .evaluate((element) => {
      return 'form' in element && element.form instanceof HTMLFormElement;
    });

  expect(hasForm).toBe(true);
});

test('has form data', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-date-time-field
          label="Label"
          name="name"
          value="2026-11-29T09:30"
        ></slab-date-time-field>
      </form>
    `,
  );

  await expect(page.locator('form')).toHaveFormData('name', '2026-11-29T09:30');
});

test(
  'has no form data when disabled',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-date-time-field
            label="Label"
            name="name"
            value="2026-11-29T09:30"
            disabled
          ></slab-date-time-field>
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
          <slab-date-time-field
            label="Label"
            value="2026-11-29T09:30"
          ></slab-date-time-field>
        </form>
      `,
    );

    await expect(page.locator('form')).toHaveFormData('name', null);
  },
);

// The input throws away anything that isn't a 24-hour "hh:mm", so the host
// does too rather than submitting it.
test(
  'drops a value that is not a date and time',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-date-time-field
            label="Label"
            name="name"
            value="2026-11-29 9:30 AM"
          ></slab-date-time-field>
        </form>
      `,
    );

    await expect(page.locator('slab-date-time-field')).toHaveJSProperty(
      'value',
      '',
    );

    await expect(page.locator('form')).toHaveFormData('name', '');
  },
);

test(
  'can be reset',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-date-time-field
            label="Label"
            value="2026-11-29T09:30"
            required
          ></slab-date-time-field>
        </form>
      `,
    );

    const host = page.locator('slab-date-time-field');

    await page.locator('[data-test="input"]').fill('');
    await callMethod(page.locator('form'), 'reset');

    await expect(host).toHaveJSProperty('value', '2026-11-29T09:30');
    await expect(host).toHaveJSProperty('validity.valid', true);

    await expect(page.locator('[data-test="input"]')).toHaveJSProperty(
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
      () =>
        html`<slab-date-time-field
          label="Label"
          required
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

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
        html`<slab-date-time-field
          label="Label"
          value="2026-11-29T09:30"
          required
        ></slab-date-time-field>`,
    );

    await expect(page.locator('slab-date-time-field')).toHaveJSProperty(
      'validity.valid',
      true,
    );
  },
);

// These three are the point of mirroring the native input's validity rather
// than reimplementing it: each rule means exactly what it means on an
// `<input type="time">`.
test(
  'is invalid when earlier than `min`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          min="2026-11-29T09:00"
          value="2026-11-29T08:59"
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.rangeUnderflow', true);
  },
);

test(
  'is invalid when later than `max`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          max="2026-11-29T17:00"
          value="2026-11-29T17:01"
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.rangeOverflow', true);
  },
);

test(
  'is invalid when it is not a `step` from `min`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          min="2026-11-29T09:00"
          step="900"
          value="2026-11-29T09:10"
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.stepMismatch', true);
  },
);

test(
  'is valid when it is a `step` from `min`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          min="2026-11-29T09:00"
          step="900"
          value="2026-11-29T09:15"
        ></slab-date-time-field>`,
    );

    await expect(page.locator('slab-date-time-field')).toHaveJSProperty(
      'validity.valid',
      true,
    );
  },
);

test(
  'is invalid after its `max`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          max="2026-11-29T17:00"
          value="2026-11-30T09:00"
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.rangeOverflow', true);
  },
);

test(
  'reports its validity',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          required
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    await callMethod(host, 'reportValidity');

    await expect(page.locator('[data-test="input"]')).toHaveJSProperty(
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
      () =>
        html`<slab-date-time-field
          label="Label"
          required
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    await callMethod(host, 'checkValidity');

    await expect(page.locator('[data-test="input"]')).toHaveJSProperty(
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
      () =>
        html`<slab-date-time-field
          label="Label"
          required
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    await callMethod(host, 'reportValidity');
    await callMethod(host, 'resetValidityFeedback');

    await expect(page.locator('[data-test="input"]')).toHaveJSProperty(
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
      () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    await host.evaluate<void, void, DateTimeField>((element) => {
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
      () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');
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
      () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    await host.evaluate<void, void, DateTimeField>((element) => {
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
      () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    await host.evaluate<void, void, DateTimeField>((element) => {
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
      () =>
        html`<slab-date-time-field
          label="Label"
          required
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    await host.evaluate<void, void, DateTimeField>((element) => {
      element.setValidity({});
    });

    // `required` and empty, so the input says invalid. The consumer said
    // otherwise, and they own it from here.
    await page.locator('[data-test="input"]').fill('2026-11-29T09:30');
    await page.locator('[data-test="input"]').fill('');

    await expect(host).toHaveJSProperty('validity.valid', true);
  },
);

test('restores its state', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-date-time-field
          label="Label"
          name="name"
          time-zone="UTC"
          time-zone-name="zone"
        ></slab-date-time-field>
      </form>
    `,
  );

  const host = page.locator('slab-date-time-field');

  // Browsers call this when restoring a page from history or autofilling.
  // Neither is practical in a test. It's given what the field submitted.
  await host.evaluate<void, void, DateTimeField>((element) => {
    const data = new FormData();

    data.append('name', '2026-11-29T09:30');
    data.append('zone', 'Asia/Tokyo');

    element.formStateRestoreCallback(data);
  });

  await expect(host).toHaveJSProperty('value', '2026-11-29T09:30');
  await expect(host).toHaveJSProperty('timeZone', 'Asia/Tokyo');

  // Without a time zone, it keeps the one it has.
  await host.evaluate<void, void, DateTimeField>((element) => {
    const data = new FormData();

    data.append('name', '2026-11-30T10:45');

    element.formStateRestoreCallback(data);
  });

  await expect(host).toHaveJSProperty('value', '2026-11-30T10:45');
  await expect(host).toHaveJSProperty('timeZone', 'Asia/Tokyo');

  // Nor does it take one without `time-zone-name`.
  await host.evaluate<void, void, DateTimeField>((element) => {
    const data = new FormData();

    data.append('name', '2026-11-30T10:45');
    data.append('zone', 'Europe/Paris');

    element.removeAttribute('time-zone-name');
    element.formStateRestoreCallback(data);
  });

  await expect(host).toHaveJSProperty('timeZone', 'Asia/Tokyo');

  await host.evaluate<void, void, DateTimeField>((element) => {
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
            <slab-date-time-field
              label="Label"
              name="name"
              value="2026-11-29T09:30"
            ></slab-date-time-field>
          </fieldset>
        </form>
      `,
    );

    const host = page.locator('slab-date-time-field');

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
          <slab-date-time-field label="Label" required></slab-date-time-field>
        </form>
      `,
    );

    const form = page.locator('form');

    // Otherwise the form navigates and takes the page with it.
    await addEventListener(form, 'submit', { preventDefault: true });
    await callMethod(form, 'requestSubmit');

    await expect(page.locator('[data-test="input"]')).toBeFocused();
  },
);

test(
  'resets to empty when it has no `value` attribute',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-date-time-field label="Label"></slab-date-time-field>
        </form>
      `,
    );

    await page.locator('[data-test="input"]').fill('2026-11-29T09:30');
    await callMethod(page.locator('form'), 'reset');

    // No `value` attribute, so the default it resets to is empty.
    await expect(page.locator('slab-date-time-field')).toHaveJSProperty(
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
          <slab-date-time-field label="Label" required></slab-date-time-field>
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
              'slab-date-time-field',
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
          <slab-date-time-field label="Label"></slab-date-time-field>
        </form>`,
    );

    const host = page.locator('slab-date-time-field');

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
            <slab-date-time-field label="Label"></slab-date-time-field>
          </fieldset>
        </form>`,
    );

    const host = page.locator('slab-date-time-field');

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
          <slab-date-time-field label="Label" required></slab-date-time-field>
        </form>`,
    );

    const host = page.locator('slab-date-time-field');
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
          <slab-date-time-field
            label="Label"
            disabled
            required
          ></slab-date-time-field>
        </form>`,
    );

    const host = page.locator('slab-date-time-field');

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
          <slab-date-time-field
            label="Label"
            name="name"
            required
          ></slab-date-time-field>
        </form>
      `,
    );

    // What a listener reads while each event is dispatched, beside what's
    // there once everything has settled. A native control's are the same.
    await page.locator('slab-date-time-field').evaluate((element) => {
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

    const input = page.locator('[data-test="input"]');

    // Filled rather than typed, because Playwright's WebKit renders a time
    // input without segments to type in.
    await input.fill('2026-11-29T21:30');
    await input.blur();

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
          <slab-date-time-field
            label="Label"
            name="name"
            required
          ></slab-date-time-field>
        </form>
      `,
    );

    // What's read straight after the property is set, beside what's there
    // once it has updated. A native control's are the same.
    const { after, before } = await page
      .locator('slab-date-time-field')
      .evaluate(async (element) => {
        const host = element as HTMLElement & { validity: ValidityState };

        const read = () => {
          return JSON.stringify({
            data: [...new FormData(host.closest('form') ?? undefined)],
            valid: host.validity.valid,
          });
        };

        (element as unknown as Record<string, unknown>).value =
          '2026-11-29T09:30';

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
          <slab-date-time-field label="Label"></slab-date-time-field>
        </form>
      `,
    );

    const host = page.locator('slab-date-time-field');

    await expect(host).toHaveJSProperty('defaultValue', '');

    await setProperty(host, 'defaultValue', '2026-11-29T09:30');
    await expect(host).toHaveAttribute('value', '2026-11-29T09:30');
    await expect(host).toHaveJSProperty('value', '2026-11-29T09:30');

    await setProperty(host, 'value', '2026-11-29T10:45');
    await expect(host).toHaveJSProperty('defaultValue', '2026-11-29T09:30');

    await callMethod(page.locator('form'), 'reset');
    await expect(host).toHaveJSProperty('value', '2026-11-29T09:30');
  },
);

test('has a `labels` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <label for="control" id="for">For</label>

      <label id="around">
        Around
        <slab-date-time-field id="control" label="Label"></slab-date-time-field>
      </label>
    `,
  );

  const ids = await page
    .locator('slab-date-time-field')
    .evaluate((element: DateTimeField) =>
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
          <slab-date-time-field custom-validity="Taken" label="Label">
          </slab-date-time-field>
        </form>
      `,
    );

    const host = page.locator('slab-date-time-field');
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
          <slab-date-time-field label="Label">
            <span slot="validity-message">Pick another</span>
          </slab-date-time-field>
        </form>
      `,
    );

    const host = page.locator('slab-date-time-field');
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
          <slab-date-time-field label="Label"></slab-date-time-field>
        </form>
      `,
    );

    const host = page.locator('slab-date-time-field');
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
  'has its time zone in its form data under `time-zone-name`',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-date-time-field
            label="Label"
            name="name"
            time-zone="America/New_York"
            time-zone-name="zone"
            value="2026-11-29T09:30"
          ></slab-date-time-field>
        </form>
      `,
    );

    const form = page.locator('form');

    await expect(form).toHaveFormData('name', '2026-11-29T09:30');
    await expect(form).toHaveFormData('zone', 'America/New_York');

    // Even without a value, as a select's is.
    await setProperty(page.locator('slab-date-time-field'), 'value', '');
    await expect(form).toHaveFormData('name', '');
    await expect(form).toHaveFormData('zone', 'America/New_York');

    await setProperty(page.locator('slab-date-time-field'), 'name', '');
    await expect(form).toHaveFormData('name', null);
    await expect(form).toHaveFormData('zone', 'America/New_York');
  },
);

test(
  'has no time zone in its form data without `time-zone-name`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-date-time-field
            label="Label"
            name="name"
            time-zone="America/New_York"
            value="2026-11-29T09:30"
          ></slab-date-time-field>
        </form>
      `,
    );

    await expect(
      page
        .locator('form')
        .evaluate((form: HTMLFormElement) => [...new FormData(form).keys()]),
    ).resolves.toStrictEqual(['name']);
  },
);

test(
  'has no time zone in its form data when disabled',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-date-time-field
            label="Label"
            name="name"
            time-zone-name="zone"
            disabled
          ></slab-date-time-field>
        </form>
      `,
    );

    await expect(page.locator('form')).toHaveFormData('zone', null);
  },
);

test(
  'resets its time zone with its form',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-date-time-field
            label="Label"
            time-zone="America/New_York"
          ></slab-date-time-field>
          <slab-date-time-field label="Other"></slab-date-time-field>
        </form>
      `,
    );

    const [first, second] = [
      page.locator('slab-date-time-field').first(),
      page.locator('slab-date-time-field').last(),
    ];

    const timeZone = await page.evaluate(
      () => new Intl.DateTimeFormat().resolvedOptions().timeZone,
    );

    await first.locator('[data-test="time-zone"]').selectOption('Asia/Tokyo');
    await second.locator('[data-test="time-zone"]').selectOption('Asia/Tokyo');
    await callMethod(page.locator('form'), 'reset');

    await expect(first).toHaveJSProperty('timeZone', 'America/New_York');
    await expect(second).toHaveJSProperty('timeZone', timeZone);
  },
);

test(
  'disables its select when disabled or readonly',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-date-time-field
            label="Label"
            name="name"
            time-zone="America/New_York"
            time-zone-name="zone"
            readonly
          ></slab-date-time-field>
        </form>
      `,
    );

    const host = page.locator('slab-date-time-field');
    const select = page.locator('[data-test="time-zone"]');

    // A native select has no `readonly`. Its time zone is still submitted.
    await expect(select).toBeDisabled();

    await expect(page.locator('form')).toHaveFormData(
      'zone',
      'America/New_York',
    );

    await setProperty(host, 'readonly', false);
    await expect(select).toBeEnabled();

    await setProperty(host, 'disabled', true);
    await expect(select).toBeDisabled();
  },
);
