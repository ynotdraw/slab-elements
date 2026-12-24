import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type TreeSelect from './tree-select.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-tree-select label="Label">
        <slab-tree-item>One</slab-tree-item>
      </slab-tree-select>`,
  );

  const isDefined = await page.evaluate(() => {
    return Boolean(customElements.get('slab-tree-select'));
  });

  expect(isDefined).toBe(true);
});

test(
  'opens and closes with `show()`, `hide()`, `toggle()` and `open`',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page, removeAttribute, setAttribute }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item>One</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await expect(host).toDispatchEvents(
      () => callMethod(host, 'show'),
      [
        { type: 'beforetoggle', bubbles: false, composed: false },
        { type: 'toggle', bubbles: false, composed: false },
      ],
    );

    await expect(host).toHaveAttribute('open');

    expect(
      await host.evaluate((element) => element.matches(':state(open)')),
    ).toBe(true);

    // Already open, so nothing happens.
    await callMethod(host, 'show');
    await callMethod(host, 'hide');

    await expect(host).not.toHaveAttribute('open');

    // Already closed, so nothing happens.
    await callMethod(host, 'hide');

    expect(await callMethod(host, 'toggle')).toBe(true);
    expect(await callMethod(host, 'toggle')).toBe(false);
    expect(await callMethod(host, 'toggle', false)).toBe(false);
    expect(await callMethod(host, 'toggle', true)).toBe(true);
    expect(await callMethod(host, 'toggle', true)).toBe(true);

    await removeAttribute(host, 'open');

    await expect(page.getByRole('tree')).toBeHidden();

    await setAttribute(host, 'open', '');

    await expect(page.getByRole('tree')).toBeVisible();

    // Before it's rendered there's no popover, so it's closed.
    const isOpen = await page.evaluate(() => {
      return document.createElement('slab-tree-select').toggle(false);
    });

    expect(isOpen).toBe(false);
  },
);

test(
  'stays closed when "beforetoggle" is cancelled',
  { tag: '@miscellaneous' },
  async ({ addEventListener, callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item>One</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await addEventListener(host, 'beforetoggle', { preventDefault: true });
    await callMethod(host, 'show');

    await expect(host).not.toHaveAttribute('open');
  },
);

test(
  'opens with `showPicker()`, which throws without a user gesture or while disabled',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item>One</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    const errorName = () =>
      host.evaluate<string | undefined, void, TreeSelect>((element) => {
        try {
          element.showPicker();
        } catch (error) {
          return error instanceof DOMException ? error.name : undefined;
        }

        return;
      });

    await callMethod(host, 'showPicker');

    await expect(host).toHaveAttribute('open');

    await callMethod(host, 'hide');
    await setAttribute(host, 'disabled', '');

    expect(await errorName()).toBe('InvalidStateError');

    await host.evaluate(() => {
      // Playwright's `evaluate()` counts as a user gesture in some browsers,
      // so the page is told there's been none.
      Object.defineProperty(navigator, 'userActivation', {
        value: { hasBeenActive: false, isActive: false },
      });
    });

    await page.locator('slab-tree-select').evaluate((element) => {
      element.removeAttribute('disabled');
    });

    expect(await errorName()).toBe('NotAllowedError');
    await expect(host).not.toHaveAttribute('open');
  },
);

test(
  'focuses its combobox with `focus()`',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item>One</slab-tree-item>
        </slab-tree-select>`,
    );

    await callMethod(page.locator('slab-tree-select'), 'focus');

    await expect(page.getByRole('combobox')).toBeFocused();
  },
);

test(
  'selects by `value` and `values`, at any depth, but not a Tree Item with children',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label" placeholder="Choose">
          <slab-tree-item value="fruit">
            Fruit
            <slab-tree-item value="apple">Apple</slab-tree-item>
            <slab-tree-item value="same">Banana</slab-tree-item>
          </slab-tree-item>
          <slab-tree-item value="same">Carrot</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');
    const combobox = page.getByRole('combobox');

    await expect(combobox).toHaveText('Choose');

    expect(
      await host.evaluate((element) =>
        element.matches(':state(placeholder-shown)'),
      ),
    ).toBe(true);

    await setProperty(host, 'value', 'apple');

    await expect(combobox).toHaveText('Apple');
    await expect(host).toHaveJSProperty('selectedItem.value', 'apple');

    await setProperty(host, 'value', 'fruit');

    await expect(host).toHaveJSProperty('value', '');

    // Only the first that matches unless `multiple`.
    await setProperty(host, 'values', ['same']);

    await expect(host).toHaveJSProperty('values', ['same']);
    await expect(combobox).toHaveText('Banana');

    await setProperty(host, 'multiple', true);
    await setProperty(host, 'values', ['same', 'apple']);

    await expect(combobox).toHaveText('Apple, Banana, Carrot');

    // Down to one when it stops being `multiple`.
    await setProperty(host, 'multiple', false);

    await expect(combobox).toHaveText('Carrot');

    await setProperty(host, 'value', '');

    await expect(host).toHaveJSProperty('values', []);
  },
);

test(
  'selects a Tree Item added later that has the value it was given, until the user selects something',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label" value="apple">
          <slab-tree-item expandable>Fruit</slab-tree-item>
          <slab-tree-item value="carrot">Carrot</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await expect(host).toHaveJSProperty('value', '');

    // As a parent's children load when it expands.
    await page
      .locator('slab-tree-item')
      .first()
      .evaluate((parent) => {
        const child = document.createElement('slab-tree-item');

        child.setAttribute('value', 'apple');
        child.textContent = 'Apple';
        parent.append(child);
      });

    await expect(host).toHaveJSProperty('value', 'apple');

    // Once the user selects something, `value` no longer applies.
    await page.getByRole('combobox').click();
    await page.getByRole('treeitem', { name: 'Carrot' }).click();

    await page
      .locator('slab-tree-item')
      .first()
      .evaluate((parent) => {
        const child = document.createElement('slab-tree-item');

        child.setAttribute('value', 'apple');
        child.textContent = 'Apple';
        parent.append(child);
      });

    await expect(host).toHaveJSProperty('value', 'carrot');
  },
);

test(
  'leaves out a nested Tree Item that is removed',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-tree-select label="Label" name="name" required>
            <slab-tree-item value="fruit"
              >Fruit<slab-tree-item value="apple" selected
                >Apple</slab-tree-item
              ></slab-tree-item
            >
          </slab-tree-select>
        </form>`,
    );

    const host = page.locator('slab-tree-select');

    await expect(host).toHaveJSProperty('value', 'apple');

    await page.locator('[value="apple"]').evaluate((element) => {
      element.remove();
    });

    await expect(host).toHaveJSProperty('validity.valueMissing', true);

    const values = await page.locator('form').evaluate((form) => {
      return new FormData(form as HTMLFormElement).getAll('name');
    });

    expect(values).toStrictEqual([]);
  },
);

test(
  'selects by a `value` set before it renders',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => {
      const element = document.createElement('slab-tree-select');

      element.label = 'Label';
      element.value = 'two';

      element.innerHTML = `
        <slab-tree-item value="one">One</slab-tree-item>
        <slab-tree-item value="two">Two</slab-tree-item>
      `;

      return html`${element}`;
    });

    await expect(page.locator('slab-tree-select')).toHaveJSProperty(
      'value',
      'two',
    );
  },
);

test(
  'closes when it is moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label" open
          ><slab-tree-item value="one">One</slab-tree-item></slab-tree-select
        >`,
    );

    const host = page.locator('slab-tree-select');

    await expect(host).toHaveJSProperty('open', true);

    await host.evaluate((element) => {
      const section = document.createElement('section');
      document.body.append(section);
      section.append(element);
    });

    await expect(host).toHaveJSProperty('open', false);
  },
);
