import { html } from 'lit';
import { type Page, expect, test } from './playwright/test.js';
import type Form from './form.js';
import type SignaturePad from './signature-pad.js';

// Slab ships no styles, so the pad is as small as its content: nothing. Each
// test that draws on it, or reads its image, gives it a size first.

const stroke = [
  { x: 10, y: 10 },
  { x: 50, y: 40 },
];

const getFormData = (page: Page, name: string) => {
  return page.locator('form').evaluate((form: HTMLFormElement, name) => {
    const value = new FormData(form).get(name);

    return typeof value === 'string' ? value : null;
  }, name);
};

test('has a `form` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-signature-pad label="Label"></slab-signature-pad>
      </form>
    `,
  );

  const hasForm = await page
    .locator('slab-signature-pad')
    .evaluate((element) => {
      return 'form' in element && element.form instanceof HTMLFormElement;
    });

  expect(hasForm).toBe(true);
});

test(
  'has its drawing as form data',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <style>
          slab-signature-pad::part(pad) {
            block-size: 100px;
            inline-size: 200px;
          }
        </style>
        <form>
          <slab-signature-pad label="Label" name="name"></slab-signature-pad>
        </form>
      `,
    );

    await expect(page.locator('form')).toHaveFormData('name', null);

    const box = await page.locator('[data-test="pad"]').boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    await page.mouse.move(x + 20, y + 20);
    await page.mouse.down();
    await page.mouse.move(x + 120, y + 60, { steps: 5 });
    await page.mouse.up();

    const value = await page
      .locator('slab-signature-pad')
      .evaluate((element: SignaturePad) => element.value);

    expect(value).toMatch(/^data:image\/png;base64,/);
    expect(await getFormData(page, 'name')).toBe(value);
  },
);

test(
  'has no form data when disabled',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <style>
          slab-signature-pad::part(pad) {
            block-size: 100px;
            inline-size: 200px;
          }
        </style>
        <form>
          <slab-signature-pad
            label="Label"
            name="name"
            disabled
          ></slab-signature-pad>
        </form>
      `,
    );

    const host = page.locator('slab-signature-pad');

    await setProperty(host, 'strokes', [stroke]);
    await expect(page.locator('form')).toHaveFormData('name', null);

    await setProperty(host, 'disabled', false);
    expect(await getFormData(page, 'name')).toMatch(/^data:image\/png/);
  },
);

test(
  'has no form data when it has no `name`',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <style>
          slab-signature-pad::part(pad) {
            block-size: 100px;
            inline-size: 200px;
          }
        </style>
        <form>
          <slab-signature-pad label="Label"></slab-signature-pad>
        </form>
      `,
    );

    await setProperty(page.locator('slab-signature-pad'), 'strokes', [stroke]);

    const entries = await page
      .locator('form')
      .evaluate((form: HTMLFormElement) => [...new FormData(form)].length);

    expect(entries).toBe(0);
  },
);

test(
  'can be reset',
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`
        <style>
          slab-signature-pad::part(pad) {
            block-size: 100px;
            inline-size: 200px;
          }
        </style>
        <form>
          <slab-signature-pad label="Label" name="name"></slab-signature-pad>
        </form>
      `,
    );

    const host = page.locator('slab-signature-pad');

    await setProperty(host, 'strokes', [stroke]);
    await callMethod(page.locator('form'), 'reset');

    await expect(host).toHaveJSProperty('strokes', []);
    await expect(host).toHaveJSProperty('value', '');
    await expect(page.locator('form')).toHaveFormData('name', null);
  },
);

test('restores its state', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () =>
      html`<style>
          slab-signature-pad::part(pad) {
            block-size: 100px;
            inline-size: 200px;
          }
        </style>
        <slab-signature-pad label="Label"></slab-signature-pad>`,
  );

  const host = page.locator('slab-signature-pad');

  // The browser calls it on navigation and autofill, neither of which a
  // test can make happen on its own. It's given the strokes as JSON, which
  // is the state the pad keeps.
  await host.evaluate((element: SignaturePad) => {
    element.formStateRestoreCallback(
      JSON.stringify([
        [
          { x: 1, y: 2 },
          { x: 3, y: 4 },
        ],
      ]),
    );
  });

  await expect(host).toHaveJSProperty('strokes', [
    [
      { x: 1, y: 2 },
      { x: 3, y: 4 },
    ],
  ]);

  await host.evaluate((element: SignaturePad) => {
    element.formStateRestoreCallback(null);
  });

  await expect(host).toHaveJSProperty('strokes', []);
});

test(
  'is valid when required and signed',
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-signature-pad label="Label" required></slab-signature-pad>
        </form>
      `,
    );

    const host = page.locator('slab-signature-pad');

    await setProperty(host, 'strokes', [stroke]);

    await expect(host).not.toDispatchEvents(async () => {
      await callMethod(host, 'checkValidity');
      await callMethod(host, 'reportValidity');
    }, [{ type: 'invalid' }]);

    await expect(host).toHaveJSProperty('validity.valid', true);
    expect(await callMethod(host, 'checkValidity')).toBe(true);
  },
);

test(
  'is valid when not required and empty',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-signature-pad label="Label"></slab-signature-pad>
        </form>
      `,
    );

    await expect(page.locator('slab-signature-pad')).toHaveJSProperty(
      'validity.valid',
      true,
    );
  },
);

test(
  'is invalid when required and empty',
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-signature-pad label="Label" required></slab-signature-pad>
        </form>
      `,
    );

    const host = page.locator('slab-signature-pad');

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.valueMissing', true);

    expect(await callMethod(host, 'checkValidity')).toBe(false);
    expect(await callMethod(host, 'reportValidity')).toBe(false);

    await expect(page.getByRole('application')).toHaveAttribute(
      'aria-invalid',
      'true',
    );

    // Signing makes it valid again.
    await setProperty(host, 'strokes', [stroke]);
    await expect(host).toHaveJSProperty('validity.valid', true);
  },
);

test(
  'is invalid on submit when required and empty, and takes focus',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-signature-pad label="Label" required></slab-signature-pad>
        </form>
      `,
    );

    const host = page.locator('slab-signature-pad');

    await expect(host).toDispatchEvents(
      () => callMethod(page.locator('form'), 'requestSubmit'),
      [{ type: 'invalid' }],
    );

    await expect(
      page.getByRole('application', { name: 'Label' }),
    ).toBeFocused();

    // The browser's own message, since none was given.
    await expect(page.locator('[data-test="validity-message"]')).toHaveText(
      /\S/,
    );
  },
);

test(
  'takes focus when `reportValidity()` finds it invalid',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-signature-pad label="Label" required></slab-signature-pad>
        </form>
      `,
    );

    await callMethod(page.locator('slab-signature-pad'), 'reportValidity');

    await expect(
      page.getByRole('application', { name: 'Label' }),
    ).toBeFocused();
  },
);

test(
  'does not take focus on submit when another control is invalid first',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <input required />
          <slab-signature-pad label="Label" required></slab-signature-pad>
        </form>
      `,
    );

    await page.locator('form').evaluate((form: HTMLFormElement) => {
      form.addEventListener('invalid', (event) => event.preventDefault(), {
        capture: true,
      });
    });

    await callMethod(page.locator('form'), 'requestSubmit');

    await expect(page.getByRole('application')).not.toBeFocused();
  },
);

test(
  'updates its validity on blur',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-signature-pad label="Label" required></slab-signature-pad>
        </form>

        <button>Button</button>
      `,
    );

    const host = page.locator('slab-signature-pad');

    await page.getByRole('application').focus();

    expect(
      await host.evaluate((element) => element.matches(':state(error)')),
    ).toBe(false);

    await page.getByRole('button', { name: 'Button' }).focus();

    // Reported, but without focus going back to it.
    await expect(page.getByRole('button', { name: 'Button' })).toBeFocused();

    expect(
      await host.evaluate((element) => element.matches(':state(error)')),
    ).toBe(true);
  },
);

test(
  'supports `setCustomValidity()`',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-signature-pad label="Label" required></slab-signature-pad>
        </form>
      `,
    );

    const host = page.locator('slab-signature-pad');
    const validityMessage = page.locator('[data-test="validity-message"]');

    await test.step('with message', async () => {
      await callMethod(host, 'setCustomValidity', 'message');
      await callMethod(host, 'reportValidity');

      await expect(host).toHaveJSProperty('validity.customError', true);
      await expect(host).toHaveJSProperty('validity.valueMissing', true);

      await expect(validityMessage).toHaveText('message', {
        useInnerText: true,
      });
    });

    await test.step('required and empty, with message', async () => {
      // Still a custom error when `required` sets validity again.
      await callMethod(host, 'setCustomValidity', 'message');

      await host.evaluate(async (element: SignaturePad) => {
        element.required = false;
        await element.updateComplete;
        element.required = true;
      });

      await expect(host).toHaveJSProperty('validity.customError', true);
    });

    await test.step('not required, with message', async () => {
      await host.evaluate(async (element: SignaturePad) => {
        element.required = false;
        await element.updateComplete;
      });

      await expect(host).toHaveJSProperty('validity.customError', true);
      await expect(host).toHaveJSProperty('validity.valueMissing', false);

      await host.evaluate(async (element: SignaturePad) => {
        element.required = true;
        await element.updateComplete;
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
  'supports `setValidity()`',
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-signature-pad label="Label" required></slab-signature-pad>
        </form>
      `,
    );

    const host = page.locator('slab-signature-pad');
    const validityMessage = page.locator('[data-test="validity-message"]');

    await setProperty(host, 'strokes', [stroke]);
    await callMethod(host, 'setValidity', { customError: true }, 'message');

    // `required` no longer sets validity once the consumer has.
    await callMethod(host, 'clear');
    await callMethod(host, 'reportValidity');

    await expect(host).toHaveJSProperty('validity.valid', false);
    await expect(host).toHaveJSProperty('validity.customError', true);
    await expect(host).toHaveJSProperty('validity.valueMissing', false);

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
          <slab-signature-pad label="Label" required></slab-signature-pad>
        </form>
      `,
    );

    const host = page.locator('slab-signature-pad');
    const validityMessage = page.locator('[data-test="validity-message"]');

    await callMethod(host, 'setCustomValidity', 'message');
    await callMethod(host, 'reportValidity');
    await expect(validityMessage).toBeVisible();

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
          <slab-signature-pad label="Label" required></slab-signature-pad>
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
              'slab-signature-pad',
            ) as SignaturePad;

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
  'is disabled by its fieldset and enabled again with it',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<form>
          <fieldset disabled>
            <slab-signature-pad label="Label"></slab-signature-pad>
          </fieldset>
        </form>`,
    );

    const host = page.locator('slab-signature-pad');
    const pad = page.getByRole('application');

    await expect(pad).toHaveAttribute('aria-disabled', 'true');
    await expect(pad).toHaveAttribute('tabindex', '-1');

    expect(
      await host.evaluate((element) => element.matches(':state(disabled)')),
    ).toBe(true);

    await page
      .locator('fieldset')
      .evaluate((fieldset: HTMLFieldSetElement) => (fieldset.disabled = false));

    await expect(pad).toHaveAttribute('aria-disabled', 'false');
    await expect(pad).toHaveAttribute('tabindex', '0');
  },
);

test(
  "shows the browser's own validity message when it's given none",
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () =>
        html`<form>
          <slab-signature-pad label="Label" required></slab-signature-pad>
        </form>`,
    );

    const host = page.locator('slab-signature-pad');
    const validityMessage = page.locator('[data-test="validity-message"]');

    const getValidationMessage = () => {
      return host.evaluate(
        (element: SignaturePad) => element.validationMessage,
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
  'has form data and is valid when read-only',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <style>
          slab-signature-pad::part(pad) {
            block-size: 100px;
            inline-size: 200px;
          }
        </style>
        <form>
          <slab-signature-pad
            label="Label"
            name="name"
            readonly
            required
          ></slab-signature-pad>
        </form>
      `,
    );

    const host = page.locator('slab-signature-pad');

    await expect(host).toHaveJSProperty('validity.valid', true);

    await setProperty(host, 'strokes', [stroke]);
    expect(await getFormData(page, 'name')).toMatch(/^data:image\/png/);
  },
);

test(
  'is current inside its "input" and "change" listeners',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <style>
          slab-signature-pad::part(pad) {
            block-size: 100px;
            inline-size: 200px;
          }
        </style>
        <form>
          <slab-signature-pad
            label="Label"
            name="name"
            required
          ></slab-signature-pad>
        </form>
      `,
    );

    // What a listener reads while each event is dispatched, beside what's
    // there once everything has settled. A native control's are the same.
    await page.locator('slab-signature-pad').evaluate((element) => {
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

    const box = await page.locator('[data-test="pad"]').boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    await page.mouse.move(x + 20, y + 20);
    await page.mouse.down();
    await page.mouse.move(x + 120, y + 60, { steps: 5 });
    await page.mouse.up();

    const { after, seen } = await page.evaluate(async () => {
      const { read, seen } = window as unknown as {
        read: () => string;
        seen: { during: string; type: string }[];
      };

      // Long enough for any update the events left pending.
      await new Promise((resolve) => setTimeout(resolve, 100));

      return { after: read(), seen };
    });

    expect(seen.map(({ type }) => type)).toStrictEqual(['input', 'change']);
    expect(seen[0]?.during).toBe(after);
    expect(seen[1]?.during).toBe(after);
  },
);

test(
  'is current as soon as its strokes are set from code',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <style>
          slab-signature-pad::part(pad) {
            block-size: 100px;
            inline-size: 200px;
          }
        </style>
        <form>
          <slab-signature-pad
            label="Label"
            name="name"
            required
          ></slab-signature-pad>
        </form>
      `,
    );

    // What's read straight after the property is set, beside what's there
    // once it has updated. A native control's are the same.
    const { after, before } = await page
      .locator('slab-signature-pad')
      .evaluate(async (element: SignaturePad) => {
        const read = () => {
          return JSON.stringify({
            data: [...new FormData(element.closest('form') ?? undefined)],
            valid: element.validity.valid,
          });
        };

        element.strokes = [
          [
            { x: 10, y: 10 },
            { x: 50, y: 40 },
          ],
        ];

        const before = read();

        await new Promise((resolve) => setTimeout(resolve, 100));

        return { after: read(), before };
      });

    expect(before).toBe(after);
    expect(before).toContain('data:image/png');
  },
);

test('has a `labels` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <label for="control" id="for">For</label>

      <label id="around">
        Around
        <slab-signature-pad id="control" label="Label"></slab-signature-pad>
      </label>
    `,
  );

  const ids = await page
    .locator('slab-signature-pad')
    .evaluate((element: SignaturePad) =>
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
          <slab-signature-pad
            custom-validity="Doesn't match"
            label="Label"
          ></slab-signature-pad>
        </form>
      `,
    );

    const host = page.locator('slab-signature-pad');
    const validityMessage = host.locator('[data-test="validity-message"]');

    await test.step('set', async () => {
      await expect(host).toHaveJSProperty('validity.customError', true);
      await expect(host).toHaveJSProperty('validationMessage', "Doesn't match");

      // Without its validity being reported first.
      await expect(validityMessage).toHaveText("Doesn't match", {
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
          <slab-signature-pad label="Label">
            <span slot="validity-message">Sign again</span>
          </slab-signature-pad>
        </form>
      `,
    );

    const host = page.locator('slab-signature-pad');
    const message = page.getByText('Sign again');

    // Only while it's invalid and its validity message shows.
    await expect(message).toBeHidden();

    await setAttribute(host, 'custom-validity', "Doesn't match");

    await expect(message).toBeVisible();
    await expect(host).toHaveJSProperty('validationMessage', "Doesn't match");
  },
);

test(
  'submits the same drawing after it is hidden',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-signature-pad::part(pad) {
              block-size: 100px;
              inline-size: 200px;
            }
          </style>
          <form>
            <slab-signature-pad
              label="Label"
              name="name"
              .strokes=${[
                [
                  { x: 10, y: 10 },
                  { x: 50, y: 50 },
                ],
              ]}
            ></slab-signature-pad>
          </form>`,
    );

    const host = page.locator('slab-signature-pad');
    const pad = page.getByRole('application');

    await expect(pad).toBeVisible();

    const value = await host.evaluate((element: SignaturePad) => element.value);

    await host.evaluate((element) => {
      element.style.display = 'none';
    });

    await expect(pad).toBeHidden();

    // Long enough for the pad to have been measured again.
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );

    await expect(host).toHaveJSProperty('value', value);
    await expect(page.locator('form')).toHaveFormData('name', value);
  },
);

test(
  'submits a drawing set while it is hidden',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-signature-pad
          hidden
          label="Label"
          style="display: none"
        ></slab-signature-pad>`,
    );

    const size = await page
      .locator('slab-signature-pad')
      .evaluate(async (element: SignaturePad) => {
        element.strokes = [
          [
            { x: 10, y: 10 },
            { x: 50, y: 30 },
          ],
        ];

        const image = new Image();
        image.src = element.value;
        await image.decode();

        return {
          height: image.naturalHeight / devicePixelRatio,
          width: image.naturalWidth / devicePixelRatio,
        };
      });

    // As far as its furthest points, and half of the ink's width.
    expect(size).toStrictEqual({ height: 31, width: 51 });
  },
);

test(
  'leaves the validity message unshown when "invalid" is cancelled',
  { tag: '@forms' },
  async ({ addEventListener, callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-signature-pad label="Label"></slab-signature-pad>
        </form>
      `,
    );

    const host = page.locator('slab-signature-pad');
    const validityMessage = host.locator('[data-test="validity-message"]');

    await callMethod(host, 'setCustomValidity', "Doesn't match");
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
      await expect(page.getByRole('application')).not.toBeFocused();
    });
  },
);
