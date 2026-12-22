import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type MonthField from './month-field.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-month-field label="Label"></slab-month-field>`);

  await expect(page.locator('slab-month-field')).toBeInTheCustomElementRegistry(
    'slab-month-field',
  );
});

test(
  'focuses its first control when focused programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-month-field label="Label"></slab-month-field>`,
    );

    await callMethod(page.locator('slab-month-field'), 'focus');

    await expect(page.locator('[data-test="month"]')).toBeFocused();
  },
);

test(
  'takes its value from the attribute and keeps the attribute as edited',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          value="2026-12"
        ></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');
    const month = page.locator('[data-test="month"]');
    const year = page.locator('[data-test="year"]');

    await expect(month).toHaveValue('12');
    await expect(year).toHaveValue('2026');

    await month.selectOption('3');
    await year.fill('2027');

    // Like a native input: the attribute is the default value, the property is
    // the current one.
    await expect(host).toHaveJSProperty('value', '2027-03');
    await expect(host).toHaveAttribute('value', '2026-12');
  },
);

test(
  'takes values set programmatically',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-month-field label="Label"></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');
    const month = page.locator('[data-test="month"]');
    const year = page.locator('[data-test="year"]');

    await setProperty(host, 'value', '0099-01');

    await expect(month).toHaveValue('1');
    await expect(year).toHaveValue('99');

    await setProperty(host, 'value', '');

    await expect(month).toHaveValue('');
    await expect(year).toHaveValue('');
  },
);

test(
  'keeps a month chosen without a year',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-month-field label="Label"></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');
    const month = page.locator('[data-test="month"]');

    await month.selectOption('5');

    // Not a month until it has a year, so the value stays empty, and what's
    // chosen stays chosen, as part of a date typed into a native input does.
    await expect(host).toHaveJSProperty('value', '');
    await expect(month).toHaveValue('5');

    await page.locator('[data-test="year"]').fill('2026');

    await expect(host).toHaveJSProperty('value', '2026-05');

    // And the same the other way, with a year cleared.
    await page.locator('[data-test="year"]').fill('');

    await expect(host).toHaveJSProperty('value', '');
    await expect(month).toHaveValue('5');
  },
);

test(
  'has `valueAsDate` and `valueAsNumber`, as a native month input does',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          value="2026-12"
        ></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    const read = () => {
      return host.evaluate<[string | null, number, string], void, MonthField>(
        (element) => [
          element.valueAsDate?.toISOString() ?? null,
          element.valueAsNumber,
          element.value,
        ],
      );
    };

    // Checked against a native month input, so they mean what its do.
    const native = await page.evaluate(() => {
      const input = document.createElement('input');

      input.type = 'month';
      input.value = '2026-12';

      return [input.valueAsDate?.toISOString() ?? null, input.valueAsNumber];
    });

    expect(await read()).toStrictEqual([...native, '2026-12']);

    await host.evaluate<void, void, MonthField>((element) => {
      element.valueAsDate = new Date('2027-03-15T12:00:00Z');
    });

    expect(await read()).toStrictEqual([
      '2027-03-01T00:00:00.000Z',
      686,
      '2027-03',
    ]);

    await host.evaluate<void, void, MonthField>((element) => {
      element.valueAsNumber = 0;
    });

    expect(await read()).toStrictEqual([
      '1970-01-01T00:00:00.000Z',
      0,
      '1970-01',
    ]);

    // Out of the native input's range, or not a date or a number, it's
    // empty.
    await host.evaluate<void, void, MonthField>((element) => {
      element.valueAsNumber = NaN;
    });

    expect(await read()).toStrictEqual([null, NaN, '']);

    await host.evaluate<void, void, MonthField>((element) => {
      element.valueAsNumber = 10_000_000;
    });

    expect(await read()).toStrictEqual([null, NaN, '']);

    await host.evaluate<void, void, MonthField>((element) => {
      element.valueAsDate = new Date('2026-12-01T00:00:00Z');
      element.valueAsDate = new Date(NaN);
    });

    expect(await read()).toStrictEqual([null, NaN, '']);

    await host.evaluate<void, void, MonthField>((element) => {
      element.valueAsDate = new Date('2026-12-01T00:00:00Z');
      element.valueAsDate = null;
    });

    expect(await read()).toStrictEqual([null, NaN, '']);

    await host.evaluate<void, void, MonthField>((element) => {
      element.valueAsDate = new Date('-000100-06-01T00:00:00Z');
    });

    expect(await read()).toStrictEqual([null, NaN, '']);
  },
);

test(
  'steps up and down, as a native month input does',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          max="2027-02"
          min="2026-01"
          step="3"
          value="2026-10"
        ></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    // Each checked against a native month input with the same attributes.
    const steps = await page.evaluate(() => {
      const input = document.createElement('input');
      const results: string[] = [];

      input.type = 'month';
      input.min = '2026-01';
      input.max = '2027-02';
      input.step = '3';
      input.value = '2026-10';

      input.stepUp();
      results.push(input.value);
      input.stepUp();
      results.push(input.value);
      input.stepDown(2);
      results.push(input.value);
      input.value = '2026-11';
      input.stepDown();
      results.push(input.value);

      return results;
    });

    const ours = await host.evaluate<string[], void, MonthField>((element) => {
      const results: string[] = [];

      element.stepUp();
      results.push(element.value);
      element.stepUp();
      results.push(element.value);
      element.stepDown(2);
      results.push(element.value);
      element.value = '2026-11';
      element.stepDown();
      results.push(element.value);

      return results;
    });

    expect(ours).toStrictEqual(steps);
    expect(ours).toStrictEqual(['2027-01', '2027-01', '2026-07', '2026-10']);
  },
);

test(
  'throws when stepped and `step` is "any", as a native input does',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          step="any"
          value="2026-10"
        ></slab-month-field>`,
    );

    const error = await page
      .locator('slab-month-field')
      .evaluate<string, void, MonthField>((element) => {
        try {
          element.stepUp();

          return '';
        } catch (error) {
          return error instanceof DOMException ? error.name : '';
        }
      });

    expect(error).toBe('InvalidStateError');
  },
);

test(
  'names its months in its language and orders its controls the same way',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div lang="en">
            <slab-month-field label="English"></slab-month-field>
          </div>
          <div lang="ja">
            <slab-month-field label="Japanese"></slab-month-field>
          </div>`,
    );

    const english = page.locator('slab-month-field').first();
    const japanese = page.locator('slab-month-field').last();

    await expect(english.locator('option').nth(1)).toHaveText('January');
    await expect(japanese.locator('option').nth(1)).toHaveText('1月');

    // Japanese writes the year first.
    await expect(english.locator('[part~="input"]').first()).toHaveAttribute(
      'data-test',
      'month',
    );

    await expect(japanese.locator('[part~="input"]').first()).toHaveAttribute(
      'data-test',
      'year',
    );

    await japanese.evaluate<void, void, MonthField>((element) => {
      element.focus();
    });

    await expect(japanese.locator('[data-test="year"]')).toBeFocused();
  },
);

test(
  'gives each control its part of `autocomplete`',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          autocomplete="cc-exp"
        ></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');
    const month = page.locator('[data-test="month"]');
    const year = page.locator('[data-test="year"]');

    await expect(month).toHaveAttribute('autocomplete', 'cc-exp-month');
    await expect(year).toHaveAttribute('autocomplete', 'cc-exp-year');

    await setProperty(host, 'autocomplete', 'billing bday');

    await expect(month).toHaveAttribute('autocomplete', 'billing bday-month');
    await expect(year).toHaveAttribute('autocomplete', 'billing bday-year');

    await setProperty(host, 'autocomplete', 'off');

    await expect(month).toHaveAttribute('autocomplete', 'off');
    await expect(year).toHaveAttribute('autocomplete', 'off');
  },
);

test(
  'hides its label visually when `hide-label` is set',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-month-field label="Label" hide-label></slab-month-field>`,
    );

    // Hidden visually rather than removed, so it still names the group and
    // its controls.
    await expect(page.locator('[part~="label"]')).toHaveCSS(
      'position',
      'absolute',
    );

    await expect(page.getByRole('group', { name: 'Label' })).toBeAttached();

    await expect(
      page.getByRole('spinbutton', { name: 'Label Year' }),
    ).toBeAttached();
  },
);

test(
  'sets a custom state for each of its states',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-month-field
          label="Label"
          disabled
          readonly
          required
        ></slab-month-field>`,
    );

    const host = page.locator('slab-month-field');

    const getStates = () => {
      return host.evaluate((element) => [
        element.matches(':state(disabled)'),
        element.matches(':state(readonly)'),
        element.matches(':state(required)'),
      ]);
    };

    expect(await getStates()).toStrictEqual([true, true, true]);

    await setProperty(host, 'disabled', false);
    await setProperty(host, 'readonly', false);
    await setProperty(host, 'required', false);

    expect(await getStates()).toStrictEqual([false, false, false]);
  },
);

// Slab ships no styles, so restyling means subclassing: a consumer extends the
// class, sets `styles`, and registers the subclass under a tag of their own.
test(
  'can be extended and registered under another tag name',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    await page.evaluate(async () => {
      // In a variable rather than written inline: TypeScript resolves a
      // literal specifier as a module, and this is a path the dev server
      // serves rather than one TypeScript can resolve.
      const path = '/src/month-field.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-month-field',
        class extends Component {},
      );

      document.body.innerHTML = `<acme-month-field label='Label'></acme-month-field>`;
    });

    await expect(
      page.locator('acme-month-field'),
    ).toBeInTheCustomElementRegistry('acme-month-field');
  },
);

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-month-field></slab-month-field>`),
    ).rejects.toThrow();
  },
);
