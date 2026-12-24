import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type TreeSelect from './tree-select.js';
import restoreState from './playwright/restore-state.js';

test('has a `form` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-tree-select label="Label">
          <slab-tree-item>One</slab-tree-item>
        </slab-tree-select>
      </form>
    `,
  );

  const hasForm = await page.locator('slab-tree-select').evaluate((element) => {
    return 'form' in element && element.form instanceof HTMLFormElement;
  });

  expect(hasForm).toBe(true);
});

test(
  'can be reset to its selected Tree Items',
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-tree-select label="Label" value="two">
            <slab-tree-item>
              Numbers
              <slab-tree-item value="one" selected>One</slab-tree-item>
              <slab-tree-item value="two">Two</slab-tree-item>
            </slab-tree-item>
          </slab-tree-select>
        </form>
      `,
    );

    const host = page.locator('slab-tree-select');

    // A Tree Item that says it's selected wins over `value`.
    await expect(host).toHaveJSProperty('value', 'one');

    await setProperty(host, 'value', 'two');
    await callMethod(page.locator('form'), 'reset');

    await expect(host).toHaveJSProperty('value', 'one');
  },
);

test(
  'can be reset to its initial value',
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-tree-select label="Label" value="two">
            <slab-tree-item value="one">One</slab-tree-item>
            <slab-tree-item value="two">Two</slab-tree-item>
          </slab-tree-select>
        </form>
      `,
    );

    const host = page.locator('slab-tree-select');

    await expect(host).toHaveJSProperty('value', 'two');

    await setProperty(host, 'value', 'one');
    await callMethod(page.locator('form'), 'reset');

    await expect(host).toHaveJSProperty('value', 'two');
  },
);

test(
  'can be reset to nothing selected',
  { tag: '@forms' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-tree-select label="Label">
            <slab-tree-item value="one">One</slab-tree-item>
          </slab-tree-select>
        </form>
      `,
    );

    const host = page.locator('slab-tree-select');

    await setProperty(host, 'value', 'one');
    await callMethod(page.locator('form'), 'reset');

    await expect(host).toHaveJSProperty('value', '');
  },
);

test(
  'has form data for its selected Tree Items',
  { tag: '@forms' },
  async ({ removeAttribute, render, page, setAttribute, setProperty }) => {
    await render(
      () => html`
        <form>
          <slab-tree-select label="Label" name="name" multiple>
            <slab-tree-item>
              Fruit
              <slab-tree-item value="apple" selected>Apple</slab-tree-item>
              <slab-tree-item value="banana" selected>Banana</slab-tree-item>
            </slab-tree-item>
            <slab-tree-item value="carrot">Carrot</slab-tree-item>
          </slab-tree-select>
        </form>
      `,
    );

    const form = page.locator('form');
    const host = page.locator('slab-tree-select');
    const banana = page.locator('slab-tree-item').nth(2);

    // One entry per value, as a native `<select multiple>` submits.
    await expect(form).toHaveFormData('name', ['apple', 'banana']);

    await test.step('a changed value', async () => {
      await setAttribute(banana, 'value', 'yellow');

      await expect(form).toHaveFormData('name', ['apple', 'yellow']);

      // Its text when it has no value, as an Option's.
      await removeAttribute(banana, 'value');

      await expect(form).toHaveFormData('name', ['apple', 'Banana']);
    });

    await test.step('a disabled Tree Item', async () => {
      await setAttribute(banana, 'disabled', '');

      await expect(form).toHaveFormData('name', ['apple']);
    });

    await test.step('a changed name', async () => {
      await setAttribute(host, 'name', 'other');

      await expect(form).toHaveFormData('other', ['apple']);
    });

    await test.step('an empty value', async () => {
      await setProperty(page.locator('slab-tree-item').nth(1), 'value', '');

      await expect(form).toHaveFormData('other', null);
    });
  },
);

test(
  'has no form data when disabled, or when it has no name',
  { tag: '@forms' },
  async ({ render, page, removeAttribute, setAttribute }) => {
    await render(
      () => html`
        <form>
          <slab-tree-select label="Label" name="name" disabled open>
            <slab-tree-item value="one" selected>One</slab-tree-item>
          </slab-tree-select>
        </form>
      `,
    );

    const form = page.locator('form');
    const host = page.locator('slab-tree-select');

    await expect(form).toHaveFormData('name', null);

    // A disabled one doesn't open.
    await expect(host).not.toHaveAttribute('open');

    await removeAttribute(host, 'disabled');

    await expect(form).toHaveFormData('name', ['one']);

    await setAttribute(host, 'name', '');

    await expect(form).toHaveFormData('name', null);
  },
);

test(
  'has no form data and closes when its fieldset is disabled',
  { tag: '@forms' },
  async ({ render, page, removeAttribute, setAttribute }) => {
    await render(
      () => html`
        <form>
          <fieldset>
            <slab-tree-select label="Label" name="name" open>
              <slab-tree-item value="one" selected>One</slab-tree-item>
            </slab-tree-select>
          </fieldset>
        </form>
      `,
    );

    const form = page.locator('form');
    const host = page.locator('slab-tree-select');

    await expect(host).toHaveAttribute('open');

    await setAttribute(page.locator('fieldset'), 'disabled', '');

    await expect(form).toHaveFormData('name', null);
    await expect(host).not.toHaveAttribute('open');

    await expect(page.getByRole('combobox')).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    await removeAttribute(page.locator('fieldset'), 'disabled');

    await expect(form).toHaveFormData('name', ['one']);
  },
);

test('restores its state', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <form>
        <slab-tree-select label="Label" name="name" multiple>
          <slab-tree-item value="one">One</slab-tree-item>
          <slab-tree-item value="two">Two</slab-tree-item>
          <slab-tree-item value="three">Three</slab-tree-item>
        </slab-tree-select>
      </form>
    `,
  );

  const host = page.locator('slab-tree-select');

  // Browsers call this when restoring a page from history or autofilling.
  // Neither is practical in a test.
  await host.evaluate<void, void, TreeSelect>((element) => {
    element.formStateRestoreCallback('two');
  });

  await expect(host).toHaveJSProperty('values', ['two']);

  await host.evaluate<void, void, TreeSelect>((element) => {
    const data = new FormData();

    data.append('name', 'one');
    data.append('name', 'three');
    data.append('name', new File([], 'file'));

    element.formStateRestoreCallback(data);
  });

  await expect(host).toHaveJSProperty('values', ['one', 'three']);

  await host.evaluate<void, void, TreeSelect>((element) => {
    element.formStateRestoreCallback(null);
  });

  await expect(host).toHaveJSProperty('values', []);
});

test(
  'is invalid when required and nothing is selected',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-tree-select label="Label" required>
            <slab-tree-item>One</slab-tree-item>
          </slab-tree-select>
        </form>
      `,
    );

    const host = page.locator('slab-tree-select');

    await expect(host).toDispatchEvents(
      () => callMethod(host, 'reportValidity'),
      [{ type: 'invalid' }],
    );

    await expect(host).toHaveJSProperty('validity.valueMissing', true);
    await expect(host).toHaveJSProperty('willValidate', true);
    expect(await callMethod(host, 'checkValidity')).toBe(false);

    await expect(page.locator('[part="validity-message"]')).toBeVisible();

    expect(await host.evaluate((element) => element.matches(':invalid'))).toBe(
      true,
    );

    // Selecting something makes it valid.
    await page.getByRole('combobox').click();
    await page.getByRole('treeitem').click();

    await expect(host).toHaveJSProperty('validity.valid', true);
    await expect(host).toHaveJSProperty('validationMessage', '');
    expect(await callMethod(host, 'checkValidity')).toBe(true);
  },
);

test(
  'takes focus when invalid on submit, unless another control is the first invalid one',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-tree-select label="One" required>
            <slab-tree-item>One</slab-tree-item>
          </slab-tree-select>

          <slab-tree-select label="Two" required>
            <slab-tree-item>One</slab-tree-item>
          </slab-tree-select>

          <button>Submit</button>
        </form>
      `,
    );

    await page.getByRole('button').click();

    await expect(page.getByRole('combobox', { name: 'One' })).toBeFocused();
  },
);

test(
  'takes focus when `reportValidity()` finds it invalid',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-tree-select label="Label" required>
            <slab-tree-item>One</slab-tree-item>
          </slab-tree-select>
        </form>
      `,
    );

    await callMethod(page.locator('form'), 'reportValidity');

    await expect(page.getByRole('combobox')).toBeFocused();
  },
);

test(
  'reports its validity when blurred',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-tree-select label="Label" required>
          <slab-tree-item>One</slab-tree-item>
        </slab-tree-select>

        <button>Button</button>
      `,
    );

    await page.getByRole('combobox').focus();
    await page.getByRole('button').focus();

    // Blurring reports validity without moving focus back.
    await expect(page.getByRole('button')).toBeFocused();
    await expect(page.locator('[part="validity-message"]')).toBeVisible();
  },
);

test(
  'supports `setCustomValidity()`, `setValidity()` and `resetValidityFeedback()`',
  { tag: '@forms' },
  async ({ callMethod, render, page, removeAttribute, setProperty }) => {
    await render(
      () => html`
        <slab-tree-select label="Label" required>
          <slab-tree-item selected>One</slab-tree-item>
        </slab-tree-select>
      `,
    );

    const host = page.locator('slab-tree-select');
    const validityMessage = page.locator('[part="validity-message"]');

    await test.step('setCustomValidity()', async () => {
      await callMethod(host, 'setCustomValidity', 'message');
      await callMethod(host, 'reportValidity');

      await expect(host).toHaveJSProperty('validity.customError', true);
      await expect(host).toHaveJSProperty('validationMessage', 'message');
      await expect(validityMessage).toHaveText('message');

      // Still invalid after something else updates it.
      await removeAttribute(host, 'required');

      await expect(host).toHaveJSProperty('validity.customError', true);

      await callMethod(host, 'setCustomValidity', '');

      await expect(host).toHaveJSProperty('validity.valid', true);
    });

    await test.step('setValidity()', async () => {
      await callMethod(host, 'setValidity', { badInput: true });
      await callMethod(host, 'reportValidity');

      await expect(host).toHaveJSProperty('validity.badInput', true);

      // From here on validity is the consumer's, whatever's selected.
      await setProperty(host, 'values', []);

      await expect(host).toHaveJSProperty('validity.valueMissing', false);

      // A space where no message was given, so there's a message to show.
      await expect(host).toHaveJSProperty('validationMessage', '');
    });

    await test.step('resetValidityFeedback()', async () => {
      await callMethod(host, 'setValidity', { badInput: true }, 'Bad');
      await callMethod(host, 'reportValidity');

      await expect(validityMessage).toHaveText('Bad');

      await callMethod(host, 'resetValidityFeedback');

      await expect(validityMessage).toBeHidden();
      await expect(host).toHaveJSProperty('validity.badInput', true);
    });
  },
);

test(
  'supports `custom-validity` and a `validity-message` slot',
  { tag: '@forms' },
  async ({ render, page, removeAttribute }) => {
    await render(
      () => html`
        <slab-tree-select label="Label" custom-validity="Taken">
          <slab-tree-item>One</slab-tree-item>
          <span slot="validity-message">Pick another</span>
        </slab-tree-select>
      `,
    );

    const host = page.locator('slab-tree-select');

    await expect(host).toHaveJSProperty('validationMessage', 'Taken');
    await expect(page.locator('[part="validity-message"]')).toBeVisible();
    await expect(page.getByText('Pick another')).toBeVisible();

    await removeAttribute(host, 'custom-validity');

    await expect(host).toHaveJSProperty('validity.valid', true);
    await expect(page.locator('[part="validity-message"]')).toBeHidden();
  },
);

test(
  'leaves the validity message unshown when "invalid" is cancelled',
  { tag: '@forms' },
  async ({ addEventListener, callMethod, render, page }) => {
    await render(
      () => html`
        <form>
          <slab-tree-select label="Label">
            <slab-tree-item>One</slab-tree-item>
          </slab-tree-select>
        </form>
      `,
    );

    const host = page.locator('slab-tree-select');
    const validityMessage = page.locator('[part="validity-message"]');

    await callMethod(host, 'setCustomValidity', 'Taken');
    await addEventListener(host, 'invalid', { preventDefault: true });

    await test.step('reportValidity()', async () => {
      await callMethod(host, 'reportValidity');

      await expect(validityMessage).toBeHidden();
    });

    await test.step('form reportValidity()', async () => {
      await callMethod(page.locator('form'), 'reportValidity');

      await expect(validityMessage).toBeHidden();
      await expect(page.getByRole('combobox')).not.toBeFocused();
    });
  },
);

test('has a `labels` property', { tag: '@forms' }, async ({ render, page }) => {
  await render(
    () => html`
      <label for="tree-select">Outside</label>

      <slab-tree-select id="tree-select" label="Label">
        <slab-tree-item>One</slab-tree-item>
      </slab-tree-select>
    `,
  );

  const count = await page
    .locator('slab-tree-select')
    .evaluate<number, void, TreeSelect>((element) => element.labels.length);

  expect(count).toBe(1);

  // A click on an outside label focuses it, as for a native control.
  await page.getByText('Outside').click();

  await expect(page.getByRole('combobox')).toBeFocused();
});

test(
  'has a `defaultValue` that is its `value` attribute',
  { tag: '@forms' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`
        <slab-tree-select label="Label">
          <slab-tree-item value="one">One</slab-tree-item>
          <slab-tree-item value="two">Two</slab-tree-item>
        </slab-tree-select>
      `,
    );

    const host = page.locator('slab-tree-select');

    await expect(host).toHaveJSProperty('defaultValue', '');

    await setProperty(host, 'defaultValue', 'two');

    await expect(host).toHaveAttribute('value', 'two');
    await expect(host).toHaveJSProperty('value', 'two');
  },
);

test(
  'restores what was selected over what is by default',
  { tag: '@forms' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label" name="name"
          ><slab-tree-item label="One" selected value="one"></slab-tree-item
          ><slab-tree-item label="Two" value="two"></slab-tree-item
        ></slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await restoreState(host, { values: ['two'] });
    await expect(host).toHaveJSProperty('values', ['two']);
  },
);

test(
  'stops showing that it is invalid when its form resets',
  { tag: '@forms' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-tree-select label="Label" required>
            <slab-tree-item>One</slab-tree-item>
          </slab-tree-select>
        </form>`,
    );

    const host = page.locator('slab-tree-select');

    const isShowingError = () =>
      host.evaluate((element) => element.matches(':state(error)'));

    await callMethod(host, 'reportValidity');
    await expect.poll(isShowingError).toBe(true);

    await callMethod(page.locator('form'), 'reset');
    await expect.poll(isShowingError).toBe(false);
    await expect(host).toHaveJSProperty('validity.valid', false);
  },
);
