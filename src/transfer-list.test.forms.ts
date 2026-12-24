import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type TransferList from './transfer-list.js';
import restoreState from './playwright/restore-state.js';

test('has a `form` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source"></slab-listbox>
          <slab-listbox label="Chosen" slot="target"></slab-listbox>
        </slab-transfer-list>
      </form>
    `,
  );

  const hasForm = await page
    .locator('slab-transfer-list')
    .evaluate<boolean, void, TransferList>((element) => {
      return element.form instanceof HTMLFormElement;
    });

  expect(hasForm).toBe(true);
});

test('has `labels`', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <label for="toppings">Toppings</label>

      <slab-transfer-list id="toppings" label="Toppings">
        <slab-listbox label="Available" slot="source"></slab-listbox>
        <slab-listbox label="Chosen" slot="target"></slab-listbox>
      </slab-transfer-list>
    `,
  );

  await expect(page.locator('slab-transfer-list')).toHaveJSProperty(
    'labels.length',
    1,
  );
});

test(
  'has form data for each Option in `target`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings" name="toppings">
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple>
              <slab-option value="cheese">Cheese</slab-option>
              <slab-option value="olives">Olives</slab-option>
              <slab-option value="">None</slab-option>
            </slab-listbox>
          </slab-transfer-list>
        </form>
      `,
    );

    const form = page.locator('form');

    await expect(form).toHaveFormData('toppings', ['cheese', 'olives']);

    await page.getByRole('button', { name: 'Add all' }).click();

    await expect(form).toHaveFormData('toppings', [
      'basil',
      'cheese',
      'olives',
    ]);
  },
);

test(
  'has no form data without a name, while disabled, or with nothing chosen',
  { tag: '@forms' },
  async ({ render, page, setAttribute, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings">
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple>
              <slab-option value="cheese">Cheese</slab-option>
            </slab-listbox>
          </slab-transfer-list>
        </form>
      `,
    );

    const host = page.locator('slab-transfer-list');
    const form = page.locator('form');

    await expect(form).toHaveFormData('toppings', []);

    await setAttribute(host, 'name', 'toppings');
    await expect(form).toHaveFormData('toppings', ['cheese']);

    await setProperty(host, 'disabled', true);
    await expect(form).toHaveFormData('toppings', []);

    await setProperty(host, 'disabled', false);
    await setProperty(host, 'values', []);
    await expect(form).toHaveFormData('toppings', []);
  },
);

test(
  'has no form data when its fieldset is disabled',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <fieldset disabled>
            <slab-transfer-list label="Toppings" name="toppings">
              <slab-listbox label="Available" slot="source"></slab-listbox>

              <slab-listbox label="Chosen" slot="target">
                <slab-option value="cheese">Cheese</slab-option>
              </slab-listbox>
            </slab-transfer-list>
          </fieldset>
        </form>
      `,
    );

    const form = page.locator('form');
    const host = page.locator('slab-transfer-list');

    await expect(form).toHaveFormData('toppings', []);

    await expect(page.locator('slab-listbox').nth(1)).toHaveJSProperty(
      'disabled',
      true,
    );

    await setProperty(page.locator('fieldset'), 'disabled', false);

    await expect(form).toHaveFormData('toppings', ['cheese']);
    await expect(host).toHaveJSProperty('disabled', false);

    await expect(page.locator('slab-listbox').nth(1)).toHaveJSProperty(
      'disabled',
      false,
    );
  },
);

test(
  'puts its Options back when its form resets',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings" name="toppings">
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
              <slab-option value="olives">Olives</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple>
              <slab-option value="cheese">Cheese</slab-option>
            </slab-listbox>
          </slab-transfer-list>
        </form>
      `,
    );

    const host = page.locator('slab-transfer-list');

    await page.getByRole('button', { name: 'Add all' }).click();
    await page.getByRole('option', { name: 'Cheese' }).click();
    await page.getByRole('button', { name: 'Remove', exact: true }).click();
    await expect(host).toHaveJSProperty('values', ['basil', 'olives']);

    await callMethod(page.locator('form'), 'reset');

    await expect(host).toHaveJSProperty('values', ['cheese']);
    await expect(page.locator('form')).toHaveFormData('toppings', ['cheese']);
  },
);

test(
  'puts back only the Options whose Listbox is still there when its form resets',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings" name="toppings">
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple>
              <slab-option value="cheese">Cheese</slab-option>
            </slab-listbox>
          </slab-transfer-list>
        </form>
      `,
    );

    const host = page.locator('slab-transfer-list');

    await host.evaluate<void, void, TransferList>((element) => {
      const option = element.querySelector('[value="cheese"]');

      if (option) {
        element.source?.append(option);
      }

      element.target?.remove();
    });

    await callMethod(page.locator('form'), 'reset');

    await expect(host.locator('slab-option')).toHaveCount(2);
    await expect(host).toHaveJSProperty('values', []);
  },
);

test('restores its state', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-transfer-list label="Toppings" name="toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
            <slab-option value="olives">Olives</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
        </slab-transfer-list>
      </form>
    `,
  );

  const host = page.locator('slab-transfer-list');

  await host.evaluate<void, void, TransferList>((element) => {
    element.formStateRestoreCallback('olives');
  });

  await expect(host).toHaveJSProperty('values', ['olives']);

  await host.evaluate<void, void, TransferList>((element) => {
    const data = new FormData();
    data.append('toppings', 'basil');
    data.append('toppings', 'olives');
    data.append('toppings', new File([], 'file'));
    element.formStateRestoreCallback(data);
  });

  await expect(host).toHaveJSProperty('values', ['basil', 'olives']);

  await host.evaluate<void, void, TransferList>((element) => {
    element.formStateRestoreCallback(null);
  });

  await expect(host).toHaveJSProperty('values', []);
});

test(
  'is invalid while required with nothing chosen',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings" required>
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
          </slab-transfer-list>
        </form>
      `,
    );

    const host = page.locator('slab-transfer-list');

    await expect(host).toHaveJSProperty('validity.valueMissing', true);

    expect(
      await host.evaluate((element) => element.matches(':state(required)')),
    ).toBe(true);

    await page.getByRole('button', { name: 'Add all' }).click();
    await expect(host).toHaveJSProperty('validity.valid', true);

    await page.getByRole('button', { name: 'Remove all' }).click();
    await expect(host).toHaveJSProperty('validity.valueMissing', true);

    await setProperty(host, 'required', false);
    await expect(host).toHaveJSProperty('validity.valid', true);
  },
);

test(
  'shows its validity message and focuses its `source` on submit when invalid',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings" required>
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
          </slab-transfer-list>

          <button>Submit</button>
        </form>
      `,
    );

    const host = page.locator('slab-transfer-list');

    await expect(host).toDispatchEvents(async () => {
      await page.getByRole('button', { name: 'Submit' }).click();
    }, [{ type: 'invalid' }]);

    await expect(page.locator('[data-test="validity-message"]')).toBeVisible();

    expect(
      await host.evaluate((element) => element.matches(':state(error)')),
    ).toBe(true);

    await expect(
      page.getByRole('listbox', { name: 'Available' }),
    ).toBeFocused();
  },
);

test(
  'focuses its `source` when its validity is reported',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings" required>
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
          </slab-transfer-list>
        </form>
      `,
    );

    await callMethod(page.locator('slab-transfer-list'), 'reportValidity');

    await expect(
      page.getByRole('listbox', { name: 'Available' }),
    ).toBeFocused();
  },
);

test(
  'leaves focus inside it where it is when its validity is reported',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings" required>
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
          </slab-transfer-list>
        </form>
      `,
    );

    const addAll = page.getByRole('button', { name: 'Add all' });

    await addAll.focus();
    await callMethod(page.locator('slab-transfer-list'), 'reportValidity');

    await expect(addAll).toBeFocused();
  },
);

test(
  "doesn't take focus when `checkValidity()` finds it invalid",
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings" required>
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
          </slab-transfer-list>
        </form>
      `,
    );

    const host = page.locator('slab-transfer-list');

    expect(await callMethod(host, 'checkValidity')).toBe(false);
    await expect(page.locator('body')).toBeFocused();
    await expect(page.locator('[data-test="validity-message"]')).toBeHidden();
  },
);

test(
  'reports its validity once focus leaves it',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings" required>
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
          </slab-transfer-list>
        </form>

        <button>Button</button>
      `,
    );

    const validityMessage = page.locator('[data-test="validity-message"]');

    await page.getByRole('listbox', { name: 'Available' }).focus();
    await page.getByRole('button', { name: 'Add all' }).focus();
    await page.getByRole('listbox', { name: 'Chosen' }).focus();

    await expect(validityMessage).toBeHidden();

    await page.getByRole('button', { name: 'Button' }).focus();

    await expect(validityMessage).toBeVisible();
    await expect(page.getByRole('button', { name: 'Button' })).toBeFocused();
  },
);

test(
  'supports `setCustomValidity()`',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings" required>
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
          </slab-transfer-list>
        </form>
      `,
    );

    const host = page.locator('slab-transfer-list');
    const validityMessage = page.locator('[data-test="validity-message"]');

    await callMethod(host, 'setCustomValidity', 'Pick one');
    await callMethod(host, 'reportValidity');

    await expect(host).toHaveJSProperty('validity.customError', true);

    await expect(validityMessage).toHaveText('Pick one', {
      useInnerText: true,
    });

    // Still invalid once moving Options changes its value.
    await page.getByRole('button', { name: 'Add all' }).click();
    await expect(host).toHaveJSProperty('validity.customError', true);

    await callMethod(host, 'setCustomValidity', '');
    await expect(host).toHaveJSProperty('validity.valid', true);
    await expect(host).toHaveJSProperty('validationMessage', '');
  },
);

test(
  'supports `setValidity()`',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings" required>
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
          </slab-transfer-list>
        </form>
      `,
    );

    const host = page.locator('slab-transfer-list');

    await callMethod(host, 'setValidity', { customError: true }, 'Nope');
    await page.getByRole('button', { name: 'Add all' }).click();

    await expect(host).toHaveJSProperty('validity.customError', true);
    await expect(host).toHaveJSProperty('validationMessage', 'Nope');

    await callMethod(host, 'setValidity', { customError: true });
    await expect(host).toHaveJSProperty('validationMessage', '');
  },
);

test(
  'supports `resetValidityFeedback()`',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings" required>
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
          </slab-transfer-list>
        </form>
      `,
    );

    const host = page.locator('slab-transfer-list');
    const validityMessage = page.locator('[data-test="validity-message"]');

    await callMethod(host, 'reportValidity');
    await expect(validityMessage).toBeVisible();

    await callMethod(host, 'resetValidityFeedback');
    await expect(validityMessage).toBeHidden();
  },
);

test(
  'supports `custom-validity`',
  { tag: '@forms' },
  async ({ removeAttribute, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings" custom-validity="Taken">
            <slab-listbox label="Available" slot="source"></slab-listbox>
            <slab-listbox label="Chosen" slot="target"></slab-listbox>
            <span slot="validity-message">Pick others</span>
          </slab-transfer-list>
        </form>
      `,
    );

    const host = page.locator('slab-transfer-list');

    await expect(host).toHaveJSProperty('validationMessage', 'Taken');
    await expect(page.getByText('Pick others')).toBeVisible();

    await removeAttribute(host, 'custom-validity');

    await expect(host).toHaveJSProperty('validity.valid', true);
    await expect(page.getByText('Pick others')).toBeHidden();
  },
);

test(
  'leaves the validity message unshown when "invalid" is cancelled',
  { tag: '@forms' },
  async ({ addEventListener, callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings" required>
            <slab-listbox label="Available" slot="source"></slab-listbox>
            <slab-listbox label="Chosen" slot="target"></slab-listbox>
          </slab-transfer-list>
        </form>
      `,
    );

    const host = page.locator('slab-transfer-list');
    const validityMessage = page.locator('[data-test="validity-message"]');

    await addEventListener(host, 'invalid', { preventDefault: true });

    await callMethod(host, 'reportValidity');
    await expect(validityMessage).toBeHidden();
    await expect(page.locator('body')).toBeFocused();

    await page.locator('form').evaluate((form: HTMLFormElement) => {
      form.requestSubmit();
    });

    await expect(validityMessage).toBeHidden();
  },
);

test(
  'will validate unless it is disabled',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-transfer-list label="Toppings">
            <slab-listbox label="Available" slot="source"></slab-listbox>
            <slab-listbox label="Chosen" slot="target"></slab-listbox>
          </slab-transfer-list>
        </form>
      `,
    );

    const host = page.locator('slab-transfer-list');

    await expect(host).toHaveJSProperty('willValidate', true);

    await setProperty(host, 'disabled', true);

    await expect(host).toHaveJSProperty('willValidate', false);
  },
);

test(
  'stops showing that it is invalid when its form resets',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-transfer-list label="Label" required>
            <slab-listbox label="Available" multiple slot="source">
              <slab-option>One</slab-option>
            </slab-listbox>
            <slab-listbox label="Chosen" multiple slot="target"></slab-listbox>
          </slab-transfer-list>
        </form>`,
    );

    const host = page.locator('slab-transfer-list');

    const isShowingError = () =>
      host.evaluate((element) => element.matches(':state(error)'));

    await callMethod(host, 'reportValidity');
    await expect.poll(isShowingError).toBe(true);

    await callMethod(page.locator('form'), 'reset');
    await expect.poll(isShowingError).toBe(false);
    await expect(host).toHaveJSProperty('validity.valid', false);
  },
);

test(
  'restores which Options were in `target`',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Label" name="name"
          ><slab-listbox label="Source" slot="source"
            ><slab-option value="one">One</slab-option></slab-listbox
          ><slab-listbox label="Target" slot="target"
            ><slab-option value="two">Two</slab-option></slab-listbox
          ></slab-transfer-list
        >`,
    );

    const host = page.locator('slab-transfer-list');

    await restoreState(host, { values: ['one'] });
    await expect(host).toHaveJSProperty('values', ['one']);
  },
);

test(
  'takes `values` set before it has its Listboxes',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="First">
          <slab-listbox label="Source" slot="source">
            <slab-option value="one">One</slab-option>
          </slab-listbox>
          <slab-listbox label="Target" slot="target"></slab-listbox>
        </slab-transfer-list>`,
    );

    // As a framework does, or a browser restoring the page.
    await page.locator('slab-transfer-list').evaluate((element) => {
      const late = document.createElement('slab-transfer-list');

      late.dataset.test = 'late';
      late.setAttribute('label', 'Late');
      late.values = ['one'];
      late.append(...element.children);
      element.replaceWith(late);
    });

    await expect(page.locator('[data-test="late"]')).toHaveJSProperty(
      'values',
      ['one'],
    );
  },
);

test(
  'leaves out an Option that was removed when its form resets',
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () =>
        html`<form>
          <slab-transfer-list label="Label">
            <slab-listbox label="Available" multiple slot="source">
              <slab-option value="one">One</slab-option>
              <slab-option value="two">Two</slab-option>
            </slab-listbox>
            <slab-listbox label="Chosen" multiple slot="target"></slab-listbox>
          </slab-transfer-list>
        </form>`,
    );

    await setProperty(page.locator('slab-transfer-list'), 'values', ['two']);

    await page
      .locator('slab-option[value="one"]')
      .evaluate((element) => element.remove());

    await callMethod(page.locator('form'), 'reset');

    await expect(page.locator('[slot="source"] slab-option')).toHaveText([
      'Two',
    ]);

    await expect(page.locator('[slot="target"] slab-option')).toHaveCount(0);
  },
);
