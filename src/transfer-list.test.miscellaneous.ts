import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type TransferList from './transfer-list.js';

test(
  'moves the selected Options to `target` with Add, in their places',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
            <slab-option value="mushrooms">Mushrooms</slab-option>
            <slab-option value="olives">Olives</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple>
            <slab-option value="cheese">Cheese</slab-option>
          </slab-listbox>
        </slab-transfer-list>`,
    );

    const host = page.locator('slab-transfer-list');
    const source = page.locator('slab-listbox[label="Available"]');
    const target = page.locator('slab-listbox[label="Chosen"]');

    await host.evaluate<void, void, TransferList>((element) => {
      if (element.source) {
        element.source.values = ['olives', 'basil'];
      }
    });

    await page.getByRole('button', { name: 'Add', exact: true }).click();

    await expect(source.getByRole('option')).toHaveText(['Mushrooms']);

    // Options keep their places among all of them, those that started in
    // `source` first.
    await expect(target.getByRole('option')).toHaveText([
      'Basil',
      'Olives',
      'Cheese',
    ]);

    await expect(target.getByRole('option', { selected: true })).toHaveCount(0);

    await expect(host).toHaveJSProperty('values', [
      'basil',
      'olives',
      'cheese',
    ]);

    await expect(host).toHaveJSProperty('value', 'basil');
  },
);

test(
  'moves Options back to where they started with Remove',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
            <slab-option value="mushrooms">Mushrooms</slab-option>
            <slab-option value="olives">Olives</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
        </slab-transfer-list>`,
    );

    const host = page.locator('slab-transfer-list');
    const source = page.locator('slab-listbox[label="Available"]');

    await page.getByRole('button', { name: 'Add all' }).click();

    await expect(host).toHaveJSProperty('values', [
      'basil',
      'mushrooms',
      'olives',
    ]);

    await host.evaluate<void, void, TransferList>((element) => {
      if (element.target) {
        element.target.values = ['olives', 'basil'];
      }
    });

    await page.getByRole('button', { name: 'Remove', exact: true }).click();

    await expect(source.getByRole('option')).toHaveText(['Basil', 'Olives']);
    await expect(host).toHaveJSProperty('values', ['mushrooms']);

    await page.getByRole('button', { name: 'Remove all' }).click();

    await expect(source.getByRole('option')).toHaveText([
      'Basil',
      'Mushrooms',
      'Olives',
    ]);

    await expect(host).toHaveJSProperty('values', []);
    await expect(host).toHaveJSProperty('value', '');
  },
);

test(
  'leaves disabled and hidden Options where they are',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
            <slab-option value="mushrooms" disabled selected>
              Mushrooms
            </slab-option>
            <slab-option value="olives" hidden>Olives</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple>
            <slab-option value="cheese" disabled>Cheese</slab-option>
          </slab-listbox>
        </slab-transfer-list>`,
    );

    const host = page.locator('slab-transfer-list');
    const add = page.getByRole('button', { name: 'Add', exact: true });
    const removeAll = page.getByRole('button', { name: 'Remove all' });

    await expect(add).toHaveAttribute('aria-disabled', 'true');
    await expect(removeAll).toHaveAttribute('aria-disabled', 'true');

    await page.getByRole('button', { name: 'Add all' }).click();

    // A disabled Option in `target` counts toward the value.
    await expect(host).toHaveJSProperty('values', ['basil', 'cheese']);

    await host.evaluate<void, void, TransferList>((element) => {
      element.querySelector('[value="olives"]')?.removeAttribute('hidden');
    });

    await expect(page.getByRole('button', { name: 'Add all' })).toHaveAttribute(
      'aria-disabled',
      'false',
    );

    await expect(removeAll).toHaveAttribute('aria-disabled', 'false');
  },
);

test(
  'moves nothing with a button that has nothing to move',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
        </slab-transfer-list>`,
    );

    const host = page.locator('slab-transfer-list');

    await expect(host).not.toDispatchEvents(async () => {
      // Forced, since Playwright waits for an `aria-disabled` button to be
      // enabled.
      await page
        .getByRole('button', { name: 'Add', exact: true })
        // eslint-disable-next-line playwright/no-force-option
        .click({ force: true });

      await page
        .getByRole('button', { name: 'Remove', exact: true })
        // eslint-disable-next-line playwright/no-force-option
        .click({ force: true });

      await page
        .getByRole('button', { name: 'Remove all' })
        // eslint-disable-next-line playwright/no-force-option
        .click({ force: true });
    }, [{ type: 'change' }]);

    await expect(host).toHaveJSProperty('values', []);
  },
);

test(
  'matches a state for each button with something to move',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil" selected>Basil</slab-option>
            <slab-option value="olives">Olives</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
        </slab-transfer-list>`,
    );

    const host = page.locator('slab-transfer-list');

    const states = () =>
      host.evaluate((element) =>
        ['can-add', 'can-add-all', 'can-remove', 'can-remove-all'].filter(
          (state) => element.matches(`:state(${state})`),
        ),
      );

    expect(await states()).toStrictEqual(['can-add', 'can-add-all']);

    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect.poll(states).toStrictEqual(['can-add-all', 'can-remove-all']);

    await page.getByRole('option', { name: 'Basil' }).click();

    await expect
      .poll(states)
      .toStrictEqual(['can-add-all', 'can-remove', 'can-remove-all']);
  },
);

test(
  'dispatches "input" and "change" when Options are moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-transfer-list label="Toppings">
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
          </slab-transfer-list>
        </form>`,
    );

    await expect(
      page.locator('slab-transfer-list'),
    ).toDispatchEvents(async () => {
      await page.getByRole('button', { name: 'Add all' }).click();
    }, [
      { type: 'input', bubbles: true, cancelable: false, composed: true },
      { type: 'change', bubbles: true, cancelable: false, composed: true },
    ]);
  },
);

test(
  'stops its Listboxes\' own "input" and "change"',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-transfer-list label="Toppings">
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
          </slab-transfer-list>
        </form>`,
    );

    await expect(page.locator('form')).not.toDispatchEvents(async () => {
      await page.getByRole('option', { name: 'Basil' }).click();
    }, [{ type: 'change' }]);

    await expect(
      page.locator('slab-listbox').first(),
    ).toDispatchEvents(async () => {
      await page.getByRole('option', { name: 'Basil' }).click();
    }, [
      { type: 'input', bubbles: true, cancelable: false, composed: true },
      { type: 'change', bubbles: true, cancelable: false, composed: true },
    ]);
  },
);

test(
  'can have its `values` set',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
            <slab-option value="olives">Olives</slab-option>
            <slab-option value="">None</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple>
            <slab-option value="cheese">Cheese</slab-option>
          </slab-listbox>
        </slab-transfer-list>`,
    );

    const host = page.locator('slab-transfer-list');
    const source = page.locator('slab-listbox[label="Available"]');

    await expect(host).not.toDispatchEvents(async () => {
      await host.evaluate<void, void, TransferList>((element) => {
        element.values = ['olives', ''];
      });
    }, [{ type: 'change' }]);

    await expect(host).toHaveJSProperty('values', ['olives']);

    await expect(source.getByRole('option')).toHaveText([
      'Basil',
      'None',
      'Cheese',
    ]);

    await host.evaluate<void, void, TransferList>((element) => {
      element.value = 'basil';
    });

    await expect(host).toHaveJSProperty('values', ['basil']);

    await host.evaluate<void, void, TransferList>((element) => {
      element.value = '';
    });

    await expect(host).toHaveJSProperty('values', []);
  },
);

test(
  'can have its `values` set before its Listboxes are slotted',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
        </slab-transfer-list>`,
    );

    const values = await page.evaluate(() => {
      const element = document.createElement('slab-transfer-list');
      element.values = ['basil'];

      return element.values;
    });

    expect(values).toStrictEqual([]);
  },
);

test(
  'follows Options added and removed from code',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<form>
          <slab-transfer-list label="Toppings" name="toppings">
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
          </slab-transfer-list>
        </form>`,
    );

    const host = page.locator('slab-transfer-list');
    const form = page.locator('form');

    await host.evaluate<void, void, TransferList>((element) => {
      const option = document.createElement('slab-option');
      option.value = 'olives';
      option.textContent = 'Olives';
      element.target?.append(option);
    });

    await expect(form).toHaveFormData('toppings', ['olives']);

    await expect(
      page.getByRole('button', { name: 'Remove all' }),
    ).toHaveAttribute('aria-disabled', 'false');

    // One added since is placed after the rest when it moves.
    await page.getByRole('button', { name: 'Add all' }).click();

    await expect(host).toHaveJSProperty('values', ['basil', 'olives']);

    await host.evaluate<void, void, TransferList>((element) => {
      element.querySelector('[value="basil"]')?.remove();
    });

    await expect(form).toHaveFormData('toppings', ['olives']);
  },
);

test(
  'moves only what an Autocomplete shows with Add all',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-autocomplete label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
            <slab-option value="olives">Olives</slab-option>
            <slab-option value="oregano">Oregano</slab-option>
          </slab-autocomplete>

          <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
        </slab-transfer-list>`,
    );

    const host = page.locator('slab-transfer-list');

    await page.getByRole('combobox').fill('o');
    await page.getByRole('combobox').pressSequentially('l');

    await page.getByRole('button', { name: 'Add all' }).click();

    await expect(host).toHaveJSProperty('values', ['olives']);
  },
);

test(
  'announces what it moved and where',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil" selected>Basil</slab-option>
            <slab-option value="olives">Olives</slab-option>
            <slab-option value="peppers">Peppers</slab-option>
          </slab-listbox>

          <slab-listbox slot="target" multiple label="Chosen"></slab-listbox>
        </slab-transfer-list>`,
    );

    await page.evaluate(() => {
      const announcements: string[] = [];

      Object.assign(globalThis, { announcements });

      Object.defineProperty(Element.prototype, 'ariaNotify', {
        configurable: true,
        value(message: string) {
          announcements.push(message);
        },
      });
    });

    const announcements = () =>
      page.evaluate(
        () =>
          (globalThis as unknown as { announcements: string[] }).announcements,
      );

    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await page.getByRole('button', { name: 'Add all' }).click();

    await page
      .locator('slab-transfer-list')
      .evaluate<void, void, TransferList>((element) => {
        element.movedLabel = (texts, list) => `${texts.join(', ')} → ${list}`;
      });

    await page.getByRole('button', { name: 'Remove all' }).click();

    expect(await announcements()).toStrictEqual([
      'Basil moved to Chosen',
      '2 items moved to Chosen',
      'Basil, Olives, Peppers → Available',
    ]);
  },
);

test(
  'names its buttons with its labels',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list
          label="Toppings"
          add-label="Choose"
          add-all-label="Choose all"
          remove-label="Unchoose"
          remove-all-label="Unchoose all"
        >
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple></slab-listbox>
          <span slot="add-icon">→</span>
        </slab-transfer-list>`,
    );

    const buttons = page.getByRole('button');

    await expect(buttons.nth(0)).toHaveAccessibleName('Choose');
    await expect(buttons.nth(1)).toHaveAccessibleName('Choose all');
    await expect(buttons.nth(2)).toHaveAccessibleName('Unchoose');
    await expect(buttons.nth(3)).toHaveAccessibleName('Unchoose all');

    await expect(page.locator('[slot="add-icon"]')).toBeVisible();
  },
);

test(
  'disables its Listboxes and buttons while it is disabled',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings" disabled>
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple>
            <slab-option value="olives">Olives</slab-option>
          </slab-listbox>
        </slab-transfer-list>`,
    );

    const host = page.locator('slab-transfer-list');
    const listboxes = page.locator('slab-listbox');

    await expect(listboxes.nth(0)).toHaveJSProperty('disabled', true);
    await expect(listboxes.nth(1)).toHaveJSProperty('disabled', true);

    await expect(
      page.locator('slab-transfer-list button[disabled]'),
    ).toHaveCount(4);

    expect(
      await host.evaluate((element) => element.matches(':state(disabled)')),
    ).toBe(true);

    // Double-clicking moves nothing either.
    await host.evaluate<void, void, TransferList>((element) => {
      element
        .querySelector('slab-option')
        ?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    });

    await expect(host).toHaveJSProperty('values', ['olives']);

    await setProperty(host, 'disabled', false);

    await expect(listboxes.nth(0)).toHaveJSProperty('disabled', false);
    await expect(listboxes.nth(1)).toHaveJSProperty('disabled', false);

    await expect(
      page.locator('slab-transfer-list button[disabled]'),
    ).toHaveCount(0);
  },
);

test(
  'leaves a Listbox that disabled itself alone',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple disabled>
            <slab-option value="basil">Basil</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple></slab-listbox>
        </slab-transfer-list>`,
    );

    await expect(page.locator('slab-listbox').first()).toHaveJSProperty(
      'disabled',
      true,
    );
  },
);

test(
  'disables a Listbox slotted while it is disabled',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings" disabled>
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple></slab-listbox>
        </slab-transfer-list>`,
    );

    await page
      .locator('slab-transfer-list')
      .evaluate<void, void, TransferList>(async (element) => {
        const listbox = document.createElement('slab-listbox');
        listbox.label = 'Others';
        listbox.slot = 'target';
        element.target?.replaceWith(listbox);
        await listbox.updateComplete;
      });

    await expect(page.locator('slab-listbox[label="Others"]')).toHaveJSProperty(
      'disabled',
      true,
    );
  },
);

test(
  'focuses its `source` Listbox when focused',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple></slab-listbox>
        </slab-transfer-list>`,
    );

    await callMethod(page.locator('slab-transfer-list'), 'focus');

    await expect(
      page.getByRole('listbox', { name: 'Available' }),
    ).toBeFocused();
  },
);

test(
  'keeps following its Options once it is moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div>
          <slab-transfer-list label="Toppings">
            <slab-listbox label="Available" slot="source" multiple>
              <slab-option value="basil">Basil</slab-option>
            </slab-listbox>

            <slab-listbox label="Chosen" slot="target" multiple> </slab-listbox>
          </slab-transfer-list>
        </div>`,
    );

    await page
      .locator('slab-transfer-list')
      .evaluate<void, void, TransferList>((element) => {
        document.body.append(element);
        element.querySelector('slab-option')?.toggleAttribute('hidden', true);
      });

    await expect(page.getByRole('button', { name: 'Add all' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
);

test(
  'finds a Listbox that is defined after it',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-transfer-list label="Toppings">
          <slab-listbox label="Available" slot="source" multiple>
            <slab-option value="basil">Basil</slab-option>
          </slab-listbox>

          <slab-listbox label="Chosen" slot="target" multiple></slab-listbox>
        </slab-transfer-list>`,
    );

    // In a variable rather than written inline: TypeScript resolves a literal
    // specifier as a module, and this is a path the dev server serves rather
    // than one TypeScript can resolve.
    const listboxPath = '/src/listbox.class.ts';

    await page.evaluate(async (path) => {
      const element = document.querySelector('slab-transfer-list');
      const late = document.createElement('late-listbox');
      late.setAttribute('label', 'Others');
      late.setAttribute('slot', 'source');
      late.innerHTML = '<slab-option value="olives">Olives</slab-option>';
      element?.querySelector('[slot="source"]')?.replaceWith(late);

      // Let the Transfer List hear its slot change before the Listbox is
      // defined.
      await new Promise(requestAnimationFrame);

      const { default: Listbox } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      customElements.define('late-listbox', class extends Listbox {});
    }, listboxPath);

    await expect(page.getByRole('button', { name: 'Add all' })).toHaveAttribute(
      'aria-disabled',
      'false',
    );

    await page.getByRole('button', { name: 'Add all' }).click();

    await expect(page.locator('slab-transfer-list')).toHaveJSProperty(
      'values',
      ['olives'],
    );
  },
);
