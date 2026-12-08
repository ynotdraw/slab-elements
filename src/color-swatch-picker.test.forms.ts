import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type ColorSwatchPicker from './color-swatch-picker.js';

test('has a `form` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-color-swatch-picker
          label="Label"
          swatches="#ff0000 #00ff00"
        ></slab-color-swatch-picker>
      </form>
    `,
  );

  const hasForm = await page
    .locator('slab-color-swatch-picker')
    .evaluate((element) => {
      return 'form' in element && element.form instanceof HTMLFormElement;
    });

  expect(hasForm).toBe(true);
});

test('has form data', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-color-swatch-picker
          label="Label"
          name="name"
          value="#3399FF"
        ></slab-color-swatch-picker>
      </form>
    `,
  );

  await expect(page.locator('form')).toHaveFormData('name', '#3399ff');
});

test(
  'has form data of "#000000" when it has no value',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-color-swatch-picker
            label="Label"
            swatches="#ff0000 #00ff00"
            name="name"
          ></slab-color-swatch-picker>
        </form>
      `,
    );

    await expect(page.locator('form')).toHaveFormData('name', '#000000');
  },
);

test(
  'has form data after it is changed',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-color-swatch-picker
            label="Label"
            swatches="#ff0000 #00ff00"
            name="name"
            value="#ff0000"
          ></slab-color-swatch-picker>
        </form>
      `,
    );

    await page.getByRole('option', { name: '#ff0000' }).press('ArrowRight');

    await expect(page.locator('form')).toHaveFormData('name', '#00ff00');
  },
);

test(
  'has no form data when disabled',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-color-swatch-picker
            label="Label"
            swatches="#ff0000 #00ff00"
            name="name"
            disabled
          ></slab-color-swatch-picker>
        </form>
      `,
    );

    await expect(page.locator('form')).toHaveFormData('name', []);
  },
);

test(
  'has no form data when it has no `name`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-color-swatch-picker
            label="Label"
            swatches="#ff0000 #00ff00"
          ></slab-color-swatch-picker>
        </form>
      `,
    );

    const entries = await page
      .locator('form')
      .evaluate((form: HTMLFormElement) => [...new FormData(form)].length);

    expect(entries).toBe(0);
  },
);

test('can be reset', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-color-swatch-picker
          label="Label"
          swatches="#ff0000 #00ff00"
          name="name"
          value="#ff0000"
        ></slab-color-swatch-picker>
      </form>
    `,
  );

  await page.getByRole('option', { name: '#ff0000' }).press('ArrowRight');

  await page.locator('form').evaluate((form: HTMLFormElement) => form.reset());

  await expect(page.locator('slab-color-swatch-picker')).toHaveJSProperty(
    'value',
    '#ff0000',
  );

  await expect(page.locator('form')).toHaveFormData('name', '#ff0000');
});

test(
  'resets to "#000000" when it has no value attribute',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-color-swatch-picker
            label="Label"
            swatches="#ff0000 #00ff00"
            name="name"
          ></slab-color-swatch-picker>
        </form>
      `,
    );

    await setProperty(
      page.locator('slab-color-swatch-picker'),
      'value',
      '#ff0000',
    );

    await page
      .locator('form')
      .evaluate((form: HTMLFormElement) => form.reset());

    await expect(page.locator('slab-color-swatch-picker')).toHaveJSProperty(
      'value',
      '#000000',
    );
  },
);

test(
  'is always valid',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000 #00ff00"
        ></slab-color-swatch-picker>`,
    );

    const host = page.locator('slab-color-swatch-picker');

    // It always has a color, as a native color input does, so there's nothing
    // for it to be invalid about.
    await expect(host).toHaveJSProperty('validity.valid', true);
    expect(await callMethod(host, 'checkValidity')).toBe(true);
    expect(await callMethod(host, 'reportValidity')).toBe(true);
  },
);

test('restores its state', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-color-swatch-picker
          label="Label"
          swatches="#ff0000 #00ff00"
          name="name"
        ></slab-color-swatch-picker>
      </form>
    `,
  );

  const host = page.locator('slab-color-swatch-picker');

  // Browsers call this when restoring a page from history or autofilling.
  // Neither is practical in a test.
  await host.evaluate<void, void, ColorSwatchPicker>((element) => {
    element.formStateRestoreCallback('#00ff00');
  });

  await expect(host).toHaveJSProperty('value', '#00ff00');

  await host.evaluate<void, void, ColorSwatchPicker>((element) => {
    element.formStateRestoreCallback(null);
  });

  await expect(host).toHaveJSProperty('value', '#000000');
});

test(
  'is disabled by its fieldset',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <fieldset>
            <slab-color-swatch-picker
              label="Label"
              swatches="#ff0000 #00ff00"
              name="name"
            ></slab-color-swatch-picker>
          </fieldset>
        </form>
      `,
    );

    const host = page.locator('slab-color-swatch-picker');

    // The browser calls `formDisabledCallback()` for us.
    await setProperty(page.locator('fieldset'), 'disabled', true);

    expect(
      await host.evaluate((element) => element.matches(':state(disabled)')),
    ).toBe(true);

    await expect(page.locator('form')).toHaveFormData('name', []);

    await expect(page.getByRole('option', { name: '#ff0000' })).toBeDisabled();
  },
);

test(
  'is enabled again after its `disabled` is turned off',
  { tag: '@forms' },
  async ({ browserName, render, page, setProperty }) => {
    await render(
      () =>
        html`<form>
          <slab-color-swatch-picker
            label="Label"
            swatches="#ff0000 #00ff00"
          ></slab-color-swatch-picker>
        </form>`,
    );

    const host = page.locator('slab-color-swatch-picker');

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
  'is invalid with a custom validity message, shown once reported',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000 #00ff00"
        ></slab-color-swatch-picker>`,
    );

    const host = page.locator('slab-color-swatch-picker');
    const message = page.getByTestId('validity-message');

    const isError = () => {
      return host.evaluate((element) => element.matches(':state(error)'));
    };

    await callMethod(host, 'setCustomValidity', 'Message');

    await expect(host).toHaveJSProperty('validity.customError', true);
    await expect(host).toHaveJSProperty('validationMessage', 'Message');
    await expect(host).toHaveJSProperty('willValidate', true);

    // Checking shows nothing. Reporting does.
    expect(await callMethod(host, 'checkValidity')).toBe(false);
    await expect(message).toHaveCount(0);

    expect(await callMethod(host, 'reportValidity')).toBe(false);
    await expect(message).toHaveText('Message');
    expect(await isError()).toBe(true);

    await callMethod(host, 'setCustomValidity', '');

    await expect(host).toHaveJSProperty('validity.valid', true);
    await expect(host).toHaveJSProperty('validationMessage', '');
    await expect(message).toHaveCount(0);
    expect(await isError()).toBe(false);
  },
);

test(
  'takes a validity of its own',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000 #00ff00"
        ></slab-color-swatch-picker>`,
    );

    const host = page.locator('slab-color-swatch-picker');

    await host.evaluate<void, void, ColorSwatchPicker>((element) => {
      element.setValidity({ rangeUnderflow: true }, 'Message');
    });

    await expect(host).toHaveJSProperty('validity.rangeUnderflow', true);
    await expect(host).toHaveJSProperty('validationMessage', 'Message');

    await callMethod(host, 'setValidity');

    await expect(host).toHaveJSProperty('validity.valid', true);
  },
);

test(
  'shows its validity message and takes focus when its form is submitted',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-color-swatch-picker
            label="Label"
            swatches="#ff0000 #00ff00"
          ></slab-color-swatch-picker>
          <button>Submit</button>
        </form>
      `,
    );

    const host = page.locator('slab-color-swatch-picker');

    let isSubmitted = false;

    await page.exposeFunction('onSubmit', () => {
      isSubmitted = true;
    });

    await page.locator('form').evaluate((form) => {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        // @ts-expect-error Exposed above.
        window.onSubmit();
      });
    });

    await callMethod(host, 'setCustomValidity', 'Message');
    await page.getByRole('button', { name: 'Submit' }).click();

    await expect(page.getByTestId('validity-message')).toHaveText('Message');
    await expect(page.getByRole('option', { name: '#ff0000' })).toBeFocused();
    expect(isSubmitted).toBe(false);
  },
);

test(
  'shows its validity message when focus leaves',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000 #00ff00"
        ></slab-color-swatch-picker>`,
    );

    const host = page.locator('slab-color-swatch-picker');

    await callMethod(host, 'setCustomValidity', 'Message');
    await page.getByRole('option', { name: '#ff0000' }).focus();

    await expect(page.getByTestId('validity-message')).toHaveCount(0);

    await page.getByRole('option', { name: '#ff0000' }).blur();

    await expect(page.getByTestId('validity-message')).toHaveText('Message');
  },
);

test(
  'hides its validity message when its form resets',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-color-swatch-picker
            label="Label"
            swatches="#ff0000 #00ff00"
          ></slab-color-swatch-picker>
        </form>
      `,
    );

    const host = page.locator('slab-color-swatch-picker');

    await callMethod(host, 'setCustomValidity', 'Message');
    await callMethod(host, 'reportValidity');

    await expect(page.getByTestId('validity-message')).toHaveText('Message');

    await page.locator('form').evaluate((form: HTMLFormElement) => {
      form.reset();
    });

    await expect(page.getByTestId('validity-message')).toHaveCount(0);
    await expect(host).toHaveJSProperty('validity.valid', false);
  },
);

test(
  'is current inside its "input" and "change" listeners',
  { tag: '@forms' },
  async ({ browserName, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-color-swatch-picker
            label="Label"
            swatches="#ff0000 #00ff00"
            name="name"
            value="#ff0000"
          ></slab-color-swatch-picker>
        </form>
      `,
    );

    // What a listener reads while each event is dispatched, beside what's
    // there once everything has settled. A native control's are the same.
    await page.locator('slab-color-swatch-picker').evaluate((element) => {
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

    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    await page.keyboard.press('ArrowRight');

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
          <slab-color-swatch-picker
            label="Label"
            swatches="#ff0000 #00ff00"
            name="name"
          ></slab-color-swatch-picker>
        </form>
      `,
    );

    // What's read straight after the property is set, beside what's there
    // once it has updated. A native control's are the same.
    const { after, before } = await page
      .locator('slab-color-swatch-picker')
      .evaluate(async (element) => {
        const host = element as HTMLElement & { validity: ValidityState };

        const read = () => {
          return JSON.stringify({
            data: [...new FormData(host.closest('form') ?? undefined)],
            valid: host.validity.valid,
          });
        };

        (element as unknown as Record<string, unknown>).value = '#ff0000';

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
          <slab-color-swatch-picker
            label="Label"
            swatches="#ff0000 #00ff00"
          ></slab-color-swatch-picker>
        </form>
      `,
    );

    const host = page.locator('slab-color-swatch-picker');

    await expect(host).toHaveJSProperty('defaultValue', '');

    await setProperty(host, 'defaultValue', '#ff0000');
    await expect(host).toHaveAttribute('value', '#ff0000');
    await expect(host).toHaveJSProperty('value', '#ff0000');

    await setProperty(host, 'value', '#0000ff');
    await expect(host).toHaveJSProperty('defaultValue', '#ff0000');

    await callMethod(page.locator('form'), 'reset');
    await expect(host).toHaveJSProperty('value', '#ff0000');
  },
);

test('has a `labels` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <label for="control" id="for">For</label>

      <label id="around">
        Around
        <slab-color-swatch-picker
          id="control"
          label="Label"
          swatches="#ff0000 #00ff00"
        ></slab-color-swatch-picker>
      </label>
    `,
  );

  const ids = await page
    .locator('slab-color-swatch-picker')
    .evaluate((element: ColorSwatchPicker) =>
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
          <slab-color-swatch-picker
            custom-validity="Taken"
            label="Label"
            swatches="#ff0000 #00ff00"
          >
          </slab-color-swatch-picker>
        </form>
      `,
    );

    const host = page.locator('slab-color-swatch-picker');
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
          <slab-color-swatch-picker label="Label" swatches="#ff0000 #00ff00">
            <span slot="validity-message">Pick another</span>
          </slab-color-swatch-picker>
        </form>
      `,
    );

    const host = page.locator('slab-color-swatch-picker');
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
          <slab-color-swatch-picker
            label="Label"
            swatches="#ff0000 #00ff00"
          ></slab-color-swatch-picker>
        </form>
      `,
    );

    const host = page.locator('slab-color-swatch-picker');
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
