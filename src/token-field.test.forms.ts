import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Form from './form.js';
import type TokenField from './token-field.js';

test('has a `form` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-token-field label="Label"></slab-token-field>
      </form>
    `,
  );

  const hasForm = await page.locator('slab-token-field').evaluate((element) => {
    return 'form' in element && element.form instanceof HTMLFormElement;
  });

  expect(hasForm).toBe(true);
});

test('has form data', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-token-field
          label="Label"
          name="name"
          value="value"
        ></slab-token-field>
      </form>
    `,
  );

  await expect(page.locator('form')).toHaveFormData('name', 'value');
});

test(
  'has no form data when disabled',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-token-field
            label="Label"
            name="name"
            value="value"
            disabled
          ></slab-token-field>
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
          <slab-token-field label="Label" value="value"></slab-token-field>
        </form>
      `,
    );

    await expect(page.locator('form')).toHaveFormData('name', null);
  },
);

test(
  'can be reset',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-token-field
            label="Label"
            value="One"
            required
          ></slab-token-field>
        </form>
      `,
    );

    const host = page.locator('slab-token-field');

    await page.getByRole('textbox').fill('');
    await callMethod(page.locator('form'), 'reset');

    await expect(host).toHaveJSProperty('value', 'One');
    await expect(host).toHaveJSProperty('validity.valid', true);

    await expect(page.getByRole('textbox')).toHaveJSProperty(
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
      () => html`<slab-token-field label="Label" required></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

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
        html`<slab-token-field
          label="Label"
          value="One"
          required
        ></slab-token-field>`,
    );

    await expect(page.locator('slab-token-field')).toHaveJSProperty(
      'validity.valid',
      true,
    );
  },
);

// The point of mirroring the native textarea's validity rather than
// reimplementing it: each rule means exactly what it means on a `<textarea>`.
test(
  'is invalid when shorter than `minlength`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label" minlength="3"></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    // Typed rather than filled: `tooShort` only applies to a value the user
    // has edited, and `fill()` sets it in one go without that counting.
    await page.getByRole('textbox').pressSequentially('On');

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.tooShort', true);
  },
);

test(
  'reports its validity',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-token-field label="Label" required></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await callMethod(host, 'reportValidity');

    await expect(page.getByRole('textbox')).toHaveJSProperty(
      'ariaInvalid',
      'true',
    );

    expect(
      await host.evaluate((element: TokenField) =>
        element.matches(':state(error)'),
      ),
    ).toBe(true);
  },
);

test(
  'checks its validity without reporting it',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-token-field label="Label" required></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await callMethod(host, 'checkValidity');

    await expect(page.getByRole('textbox')).toHaveJSProperty(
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
      () => html`<slab-token-field label="Label" required></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await callMethod(host, 'reportValidity');
    await callMethod(host, 'resetValidityFeedback');

    await expect(page.getByRole('textbox')).toHaveJSProperty(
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
      () => html`<slab-token-field label="Label"></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await host.evaluate<void, void, TokenField>((element) => {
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
      () => html`<slab-token-field label="Label"></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');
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
      () => html`<slab-token-field label="Label"></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await host.evaluate<void, void, TokenField>((element) => {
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
      () => html`<slab-token-field label="Label"></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await host.evaluate<void, void, TokenField>((element) => {
      element.setValidity({ tooLong: true }, 'Message');
    });

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.tooLong', true);

    await callMethod(host, 'reportValidity');

    await expect(page.locator('[data-test="validity-message"]')).toHaveText(
      'Message',
    );
  },
);

test(
  'stops mirroring the textarea once a validity of its own is set',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-token-field label="Label" required></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await host.evaluate<void, void, TokenField>((element) => {
      element.setValidity({});
    });

    // `required` and empty, so the textarea says invalid. The consumer said
    // otherwise, and they own it from here.
    await page.getByRole('textbox').fill('One');
    await page.getByRole('textbox').fill('');

    await expect(host).toHaveJSProperty('validity.valid', true);
  },
);

test('restores its state', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-token-field label="Label" name="name"></slab-token-field>
      </form>
    `,
  );

  const host = page.locator('slab-token-field');

  // Browsers call this when restoring a page from history or autofilling.
  // Neither is practical in a test. What it saved has its tokens.
  await host.evaluate<void, void, TokenField>((element) => {
    element.formStateRestoreCallback(
      JSON.stringify({
        tokens: [{ start: 3, text: '@Ann', value: 'u1' }],
        value: 'Hi @Ann',
      }),
    );
  });

  await expect(host).toHaveJSProperty('value', 'Hi @Ann');

  await expect(host).toHaveJSProperty('tokens', [
    { start: 3, text: '@Ann', value: 'u1' },
  ]);

  // Autofill is plain text.
  await host.evaluate<void, void, TokenField>((element) => {
    element.formStateRestoreCallback('One');
  });

  await expect(host).toHaveJSProperty('value', 'One');
  await expect(host).toHaveJSProperty('tokens', []);

  await host.evaluate<void, void, TokenField>((element) => {
    element.formStateRestoreCallback('{"value":1}');
  });

  await expect(host).toHaveJSProperty('value', '{"value":1}');

  await host.evaluate<void, void, TokenField>((element) => {
    element.formStateRestoreCallback('null');
  });

  await expect(host).toHaveJSProperty('value', 'null');

  await host.evaluate<void, void, TokenField>((element) => {
    element.formStateRestoreCallback(null);
  });

  await expect(host).toHaveJSProperty('value', '');
});

test(
  "submits each token's value under `token-name`",
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-token-field label="Label" name="message" token-name="mentions">
            <slab-option value="u1">Ann Lee</slab-option>
            <slab-option value="u2">Bo Chen</slab-option>
          </slab-token-field>
        </form>
      `,
    );

    await page.getByRole('textbox').pressSequentially('@bo');
    await page.keyboard.press('Enter');
    await page.keyboard.type('and @an');
    await page.keyboard.press('Enter');

    await expect(page.locator('form')).toHaveFormData(
      'message',
      '@Bo Chen and @Ann Lee ',
    );

    await expect(page.locator('form')).toHaveFormData('mentions', ['u2', 'u1']);
  },
);

test(
  'submits only its tokens without a `name`',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-token-field label="Label" token-name="mentions" value="@Ann">
          </slab-token-field>
        </form>
      `,
    );

    const host = page.locator('slab-token-field');

    await setProperty(host, 'tokens', [
      { start: 0, text: '@Ann', value: 'u1' },
    ]);

    await expect(page.locator('form')).toHaveFormData('mentions', 'u1');
    await expect(page.locator('form')).toHaveFormData('message', null);

    await setProperty(host, 'disabled', true);

    await expect(page.locator('form')).toHaveFormData('mentions', null);
  },
);

test(
  'drops its tokens when its form resets',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-token-field label="Label" name="message" token-name="mentions">
            <slab-option value="u1">Ann Lee</slab-option>
          </slab-token-field>
        </form>
      `,
    );

    const host = page.locator('slab-token-field');

    await page.getByRole('textbox').pressSequentially('@an');
    await page.keyboard.press('Enter');

    await page.locator('form').evaluate((form: HTMLFormElement) => {
      form.reset();
    });

    await expect(host).toHaveJSProperty('value', '');
    await expect(host).toHaveJSProperty('tokens', []);
    await expect(page.locator('form')).toHaveFormData('mentions', null);
  },
);

test(
  'is disabled by its fieldset',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <fieldset>
            <slab-token-field
              label="Label"
              name="name"
              value="value"
            ></slab-token-field>
          </fieldset>
        </form>
      `,
    );

    const host = page.locator('slab-token-field');

    // The browser calls `formDisabledCallback()` for us.
    await setProperty(page.locator('fieldset'), 'disabled', true);

    expect(
      await host.evaluate((element: TokenField) =>
        element.matches(':state(disabled)'),
      ),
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
          <slab-token-field label="Label" required></slab-token-field>
        </form>
      `,
    );

    const form = page.locator('form');

    // Otherwise the form navigates and takes the page with it.
    await addEventListener(form, 'submit', { preventDefault: true });
    await callMethod(form, 'requestSubmit');

    await expect(page.getByRole('textbox')).toBeFocused();
  },
);

test(
  'resets to empty when it has no `value` attribute',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-token-field label="Label"></slab-token-field>
        </form>
      `,
    );

    await page.getByRole('textbox').fill('One');
    await callMethod(page.locator('form'), 'reset');

    // No `value` attribute, so the default it resets to is empty.
    await expect(page.locator('slab-token-field')).toHaveJSProperty(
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
          <slab-token-field label="Label" required></slab-token-field>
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
              'slab-token-field',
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
          <slab-token-field label="Label"></slab-token-field>
        </form>`,
    );

    const host = page.locator('slab-token-field');

    await setProperty(host, 'disabled', true);
    await expect(host).toHaveAttribute('disabled');
    await setProperty(host, 'disabled', false);
    await expect(host).not.toHaveAttribute('disabled');

    expect(
      await host.evaluate((element: TokenField) =>
        element.matches(':state(disabled)'),
      ),
    ).toBe(false);

    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');

    expect(
      await host.evaluate((element: TokenField) =>
        element.matches(':focus-within'),
      ),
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
            <slab-token-field label="Label"></slab-token-field>
          </fieldset>
        </form>`,
    );

    const host = page.locator('slab-token-field');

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
      await host.evaluate((element: TokenField) =>
        element.matches(':state(disabled)'),
      ),
    ).toBe(false);

    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');

    expect(
      await host.evaluate((element: TokenField) =>
        element.matches(':focus-within'),
      ),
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
          <slab-token-field label="Label" required></slab-token-field>
        </form>`,
    );

    const host = page.locator('slab-token-field');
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
          <slab-token-field label="Label" disabled required></slab-token-field>
        </form>`,
    );

    const host = page.locator('slab-token-field');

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
          <slab-token-field
            label="Label"
            name="name"
            required
          ></slab-token-field>
        </form>
      `,
    );

    // What a listener reads while each event is dispatched, beside what's
    // there once everything has settled. A native control's are the same.
    await page.locator('slab-token-field').evaluate((element) => {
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

    const input = page.getByRole('textbox');

    await input.pressSequentially('a');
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
          <slab-token-field
            label="Label"
            name="name"
            required
          ></slab-token-field>
        </form>
      `,
    );

    // What's read straight after the property is set, beside what's there
    // once it has updated. A native control's are the same.
    const { after, before } = await page
      .locator('slab-token-field')
      .evaluate(async (element) => {
        const host = element as HTMLElement & { validity: ValidityState };

        const read = () => {
          return JSON.stringify({
            data: [...new FormData(host.closest('form') ?? undefined)],
            valid: host.validity.valid,
          });
        };

        (element as unknown as Record<string, unknown>).value = 'value';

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
          <slab-token-field label="Label"></slab-token-field>
        </form>
      `,
    );

    const host = page.locator('slab-token-field');

    await expect(host).toHaveJSProperty('defaultValue', '');

    await setProperty(host, 'defaultValue', 'One');
    await expect(host).toHaveAttribute('value', 'One');
    await expect(host).toHaveJSProperty('value', 'One');

    await setProperty(host, 'value', 'Two');
    await expect(host).toHaveJSProperty('defaultValue', 'One');

    await callMethod(page.locator('form'), 'reset');
    await expect(host).toHaveJSProperty('value', 'One');
  },
);

test('has a `labels` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <label for="control" id="for">For</label>

      <label id="around">
        Around
        <slab-token-field id="control" label="Label"></slab-token-field>
      </label>
    `,
  );

  const ids = await page
    .locator('slab-token-field')
    .evaluate((element: TokenField) =>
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
          <slab-token-field custom-validity="Taken" label="Label">
          </slab-token-field>
        </form>
      `,
    );

    const host = page.locator('slab-token-field');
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
          <slab-token-field label="Label">
            <span slot="validity-message">Pick another</span>
          </slab-token-field>
        </form>
      `,
    );

    const host = page.locator('slab-token-field');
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
          <slab-token-field label="Label"></slab-token-field>
        </form>
      `,
    );

    const host = page.locator('slab-token-field');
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
