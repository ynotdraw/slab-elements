import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type AngleSlider from './angle-slider.js';

test('has a `form` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-angle-slider label="Label"></slab-angle-slider>
      </form>
    `,
  );

  const hasForm = await page
    .locator('slab-angle-slider')
    .evaluate((element) => {
      return 'form' in element && element.form instanceof HTMLFormElement;
    });

  expect(hasForm).toBe(true);
});

test('has form data', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-angle-slider
          label="Label"
          name="name"
          value="-90"
        ></slab-angle-slider>
      </form>
    `,
  );

  await expect(page.locator('form')).toHaveFormData('name', '270');
});

test(
  'has form data of "0" when it has no value',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-angle-slider label="Label" name="name"></slab-angle-slider>
        </form>
      `,
    );

    await expect(page.locator('form')).toHaveFormData('name', '0');
  },
);

test(
  'has form data after it is changed',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-angle-slider
            label="Label"
            name="name"
            value="90"
          ></slab-angle-slider>
        </form>
      `,
    );

    await page.getByRole('slider', { name: 'Label' }).press('PageUp');

    await expect(page.locator('form')).toHaveFormData('name', '126');
  },
);

test(
  'has no form data when disabled',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-angle-slider
            label="Label"
            name="name"
            disabled
          ></slab-angle-slider>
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
          <slab-angle-slider label="Label"></slab-angle-slider>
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
        <slab-angle-slider
          label="Label"
          name="name"
          value="90"
        ></slab-angle-slider>
      </form>
    `,
  );

  await page.getByRole('slider', { name: 'Label' }).press('PageUp');

  await page.locator('form').evaluate((form: HTMLFormElement) => form.reset());

  await expect(page.locator('slab-angle-slider')).toHaveJSProperty(
    'value',
    '90',
  );

  await expect(page.locator('form')).toHaveFormData('name', '90');
});

test(
  'resets to "0" when it has no value attribute',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-angle-slider label="Label" name="name"></slab-angle-slider>
        </form>
      `,
    );

    await setProperty(page.locator('slab-angle-slider'), 'value', '90');

    await page
      .locator('form')
      .evaluate((form: HTMLFormElement) => form.reset());

    await expect(page.locator('slab-angle-slider')).toHaveJSProperty(
      'value',
      '0',
    );
  },
);

test(
  'is always valid',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-angle-slider label="Label"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');

    // Every angle is on the dial, as a range input's value is always in range,
    // so there's nothing for it to be invalid about.
    await expect(host).toHaveJSProperty('validity.valid', true);
    expect(await callMethod(host, 'checkValidity')).toBe(true);
    expect(await callMethod(host, 'reportValidity')).toBe(true);
  },
);

test('restores its state', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-angle-slider label="Label" name="name"></slab-angle-slider>
      </form>
    `,
  );

  const host = page.locator('slab-angle-slider');

  // Browsers call this when restoring a page from history or autofilling.
  // Neither is practical in a test.
  await host.evaluate<void, void, AngleSlider>((element) => {
    element.formStateRestoreCallback('120');
  });

  await expect(host).toHaveJSProperty('value', '120');

  await host.evaluate<void, void, AngleSlider>((element) => {
    element.formStateRestoreCallback(null);
  });

  await expect(host).toHaveJSProperty('value', '0');
});

test(
  'is disabled by its fieldset',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <fieldset>
            <slab-angle-slider label="Label" name="name"></slab-angle-slider>
          </fieldset>
        </form>
      `,
    );

    const host = page.locator('slab-angle-slider');

    // The browser calls `formDisabledCallback()` for us.
    await setProperty(page.locator('fieldset'), 'disabled', true);

    expect(
      await host.evaluate((element) => element.matches(':state(disabled)')),
    ).toBe(true);

    await expect(page.locator('form')).toHaveFormData('name', []);

    await expect(page.getByRole('slider', { name: 'Label' })).toBeDisabled();
  },
);

test(
  'is enabled again after its `disabled` is turned off',
  { tag: '@forms' },
  async ({ browserName, render, page, setProperty }) => {
    await render(
      () =>
        html`<form>
          <slab-angle-slider label="Label"></slab-angle-slider>
        </form>`,
    );

    const host = page.locator('slab-angle-slider');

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
      () => html`<slab-angle-slider label="Label"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');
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
      () => html`<slab-angle-slider label="Label"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');

    await host.evaluate<void, void, AngleSlider>((element) => {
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
          <slab-angle-slider label="Label"></slab-angle-slider>
          <button>Submit</button>
        </form>
      `,
    );

    const host = page.locator('slab-angle-slider');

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
    await expect(page.getByRole('slider', { name: 'Label' })).toBeFocused();
    expect(isSubmitted).toBe(false);
  },
);

test(
  'shows its validity message when focus leaves',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-angle-slider label="Label"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');

    await callMethod(host, 'setCustomValidity', 'Message');
    await page.getByRole('slider', { name: 'Label' }).focus();

    await expect(page.getByTestId('validity-message')).toHaveCount(0);

    await page.getByRole('slider', { name: 'Label' }).blur();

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
          <slab-angle-slider label="Label"></slab-angle-slider>
        </form>
      `,
    );

    const host = page.locator('slab-angle-slider');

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
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-angle-slider
            label="Label"
            name="name"
            value="90"
          ></slab-angle-slider>
        </form>
      `,
    );

    // What a listener reads while each event is dispatched, beside what's
    // there once everything has settled. A native control's are the same.
    await page.locator('slab-angle-slider').evaluate((element) => {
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
          <slab-angle-slider label="Label" name="name"></slab-angle-slider>
        </form>
      `,
    );

    // What's read straight after the property is set, beside what's there
    // once it has updated. A native control's are the same.
    const { after, before } = await page
      .locator('slab-angle-slider')
      .evaluate(async (element) => {
        const host = element as HTMLElement & { validity: ValidityState };

        const read = () => {
          return JSON.stringify({
            data: [...new FormData(host.closest('form') ?? undefined)],
            valid: host.validity.valid,
          });
        };

        (element as unknown as Record<string, unknown>).value = '90';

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
          <slab-angle-slider label="Label"></slab-angle-slider>
        </form>
      `,
    );

    const host = page.locator('slab-angle-slider');

    await expect(host).toHaveJSProperty('defaultValue', '');

    await setProperty(host, 'defaultValue', '90');
    await expect(host).toHaveAttribute('value', '90');
    await expect(host).toHaveJSProperty('value', '90');

    await setProperty(host, 'value', '180');
    await expect(host).toHaveJSProperty('defaultValue', '90');

    await callMethod(page.locator('form'), 'reset');
    await expect(host).toHaveJSProperty('value', '90');
  },
);

test('has a `labels` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <label for="control" id="for">For</label>

      <label id="around">
        Around
        <slab-angle-slider id="control" label="Label"></slab-angle-slider>
      </label>
    `,
  );

  const ids = await page
    .locator('slab-angle-slider')
    .evaluate((element: AngleSlider) =>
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
          <slab-angle-slider custom-validity="Taken" label="Label">
          </slab-angle-slider>
        </form>
      `,
    );

    const host = page.locator('slab-angle-slider');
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
          <slab-angle-slider label="Label">
            <span slot="validity-message">Pick another</span>
          </slab-angle-slider>
        </form>
      `,
    );

    const host = page.locator('slab-angle-slider');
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
          <slab-angle-slider label="Label"></slab-angle-slider>
        </form>
      `,
    );

    const host = page.locator('slab-angle-slider');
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
