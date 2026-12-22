import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type WeekField from './week-field.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-week-field label="Label"></slab-week-field>`);

  await expect(page.locator('slab-week-field')).toBeInTheCustomElementRegistry(
    'slab-week-field',
  );
});

test(
  'focuses its year when focused programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(() => html`<slab-week-field label="Label"></slab-week-field>`);

    await callMethod(page.locator('slab-week-field'), 'focus');

    await expect(page.locator('[data-test="year"]')).toBeFocused();
  },
);

test(
  'takes its value from the attribute and keeps the attribute as edited',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-week-field
          label="Label"
          value="2026-W52"
        ></slab-week-field>`,
    );

    const host = page.locator('slab-week-field');
    const week = page.locator('[data-test="week"]');
    const year = page.locator('[data-test="year"]');

    await expect(week).toHaveValue('52');
    await expect(year).toHaveValue('2026');

    await week.selectOption('3');
    await year.fill('2027');

    // Like a native input: the attribute is the default value, the property is
    // the current one.
    await expect(host).toHaveJSProperty('value', '2027-W03');
    await expect(host).toHaveAttribute('value', '2026-W52');
  },
);

test(
  'takes values set programmatically',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(() => html`<slab-week-field label="Label"></slab-week-field>`);

    const host = page.locator('slab-week-field');
    const week = page.locator('[data-test="week"]');
    const year = page.locator('[data-test="year"]');

    await setProperty(host, 'value', '0099-W01');

    await expect(week).toHaveValue('1');
    await expect(year).toHaveValue('99');

    await setProperty(host, 'value', '');

    await expect(week).toHaveValue('');
    await expect(year).toHaveValue('');
  },
);

test(
  'drops a week its year does not have',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(() => html`<slab-week-field label="Label"></slab-week-field>`);

    const host = page.locator('slab-week-field');

    // 2026 has 53 weeks and 2025 has 52, as on a native week input.
    await setProperty(host, 'value', '2026-W53');
    await expect(host).toHaveJSProperty('value', '2026-W53');

    await setProperty(host, 'value', '2025-W53');
    await expect(host).toHaveJSProperty('value', '');

    await setProperty(host, 'value', '2026-W00');
    await expect(host).toHaveJSProperty('value', '');

    await setProperty(host, 'value', '2026-53');
    await expect(host).toHaveJSProperty('value', '');
  },
);

test(
  'shows each week with its days once it has a year',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-week-field label="Label"></slab-week-field>`);

    const host = page.locator('slab-week-field');
    const week = page.locator('[data-test="week"]');
    const options = week.locator('option:not([hidden])');

    // Every week a year can have, with no days to show yet.
    await expect(options).toHaveCount(54);
    await expect(options.nth(1)).toHaveText('Week 1');

    await page.locator('[data-test="year"]').fill('2025');

    // 2025 has no week 53.
    await expect(options).toHaveCount(53);

    await expect(options.nth(1)).toHaveText(
      'Week 1, Dec 30, 2024 – Jan 5, 2025',
    );

    await week.selectOption('52');
    await expect(host).toHaveJSProperty('value', '2025-W52');
  },
);

test(
  'is `badInput` when week 53 is chosen and the year has none',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-week-field
          label="Label"
          value="2026-W53"
        ></slab-week-field>`,
    );

    const host = page.locator('slab-week-field');

    await page.locator('[data-test="year"]').fill('2025');

    // Week 53 stays chosen, so the year can be changed back.
    await expect(host).toHaveJSProperty('value', '');
    await expect(host).toHaveJSProperty('validity.badInput', true);
    await expect(page.locator('[data-test="week"]')).toHaveValue('53');

    await page.locator('[data-test="year"]').fill('2026');

    await expect(host).toHaveJSProperty('value', '2026-W53');
    await expect(host).toHaveJSProperty('validity.valid', true);
  },
);

test(
  'keeps a week chosen without a year',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-week-field label="Label"></slab-week-field>`);

    const host = page.locator('slab-week-field');
    const week = page.locator('[data-test="week"]');

    await week.selectOption('5');

    // Not a week until it has a year, so the value stays empty, and what's
    // chosen stays chosen, as part of a week typed into a native input does.
    await expect(host).toHaveJSProperty('value', '');
    await expect(host).toHaveJSProperty('validity.badInput', true);
    await expect(week).toHaveValue('5');

    await page.locator('[data-test="year"]').fill('2026');

    await expect(host).toHaveJSProperty('value', '2026-W05');
  },
);

test(
  'has `valueAsDate` and `valueAsNumber`, as a native week input does',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-week-field
          label="Label"
          value="2026-W01"
        ></slab-week-field>`,
    );

    const host = page.locator('slab-week-field');

    const read = () => {
      return host.evaluate<[string | null, number, string], void, WeekField>(
        (element) => [
          element.valueAsDate?.toISOString() ?? null,
          element.valueAsNumber,
          element.value,
        ],
      );
    };

    // Each checked against a native week input, so they mean what its do.
    const native = await page.evaluate(() => {
      const input = document.createElement('input');
      const results: [string | null, number, string][] = [];

      const record = () => {
        results.push([
          input.valueAsDate?.toISOString() ?? null,
          input.valueAsNumber,
          input.value,
        ]);
      };

      input.type = 'week';
      input.value = '2026-W01';
      record();
      input.valueAsDate = new Date('2027-01-02T12:00:00Z');
      record();
      input.valueAsNumber = 0;
      record();

      return results;
    });

    const ours = [await read()];

    await host.evaluate<void, void, WeekField>((element) => {
      element.valueAsDate = new Date('2027-01-02T12:00:00Z');
    });

    ours.push(await read());

    await host.evaluate<void, void, WeekField>((element) => {
      element.valueAsNumber = 0;
    });

    ours.push(await read());

    expect(ours).toStrictEqual(native);

    expect(ours).toStrictEqual([
      ['2025-12-29T00:00:00.000Z', 1_766_966_400_000, '2026-W01'],
      ['2026-12-28T00:00:00.000Z', 1_798_416_000_000, '2026-W53'],
      ['1969-12-29T00:00:00.000Z', -259_200_000, '1970-W01'],
    ]);

    // Out of the native input's range, or not a date or a number, it's
    // empty.
    await host.evaluate<void, void, WeekField>((element) => {
      element.valueAsNumber = NaN;
    });

    expect(await read()).toStrictEqual([null, NaN, '']);

    await host.evaluate<void, void, WeekField>((element) => {
      element.valueAsDate = new Date('-000100-06-01T00:00:00Z');
    });

    expect(await read()).toStrictEqual([null, NaN, '']);

    await host.evaluate<void, void, WeekField>((element) => {
      element.value = '2026-W01';
      element.valueAsDate = null;
    });

    expect(await read()).toStrictEqual([null, NaN, '']);
  },
);

test(
  'steps up and down, as a native week input does',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-week-field
          label="Label"
          max="2027-W02"
          min="2026-W40"
          step="3"
          value="2026-W49"
        ></slab-week-field>`,
    );

    const host = page.locator('slab-week-field');

    // Each checked against a native week input with the same attributes.
    const steps = await page.evaluate(() => {
      const input = document.createElement('input');
      const results: string[] = [];

      input.type = 'week';
      input.min = '2026-W40';
      input.max = '2027-W02';
      input.step = '3';
      input.value = '2026-W49';

      input.stepUp();
      results.push(input.value);
      input.stepUp(2);
      results.push(input.value);
      input.stepDown(3);
      results.push(input.value);
      input.value = '2026-W50';
      input.stepDown();
      results.push(input.value);

      return results;
    });

    const ours = await host.evaluate<string[], void, WeekField>((element) => {
      const results: string[] = [];

      element.stepUp();
      results.push(element.value);
      element.stepUp(2);
      results.push(element.value);
      element.stepDown(3);
      results.push(element.value);
      element.value = '2026-W50';
      element.stepDown();
      results.push(element.value);

      return results;
    });

    expect(ours).toStrictEqual(steps);
  },
);

test(
  'is empty when stepped past the last week a native week input has',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-week-field
          label="Label"
          value="275760-W01"
        ></slab-week-field>`,
    );

    const host = page.locator('slab-week-field');

    // Its last weeks are past the last day a `Date` reaches, so they have no
    // days to show.
    await expect(page.locator('option').nth(52)).toHaveText('Week 52');

    await host.evaluate<void, void, WeekField>((element) => {
      element.stepUp(100);
    });

    await expect(host).toHaveJSProperty('value', '');

    // The last week a native week input has.
    await setProperty(host, 'value', '275760-W37');
    await expect(host).toHaveJSProperty('value', '275760-W37');

    await setProperty(host, 'value', '275760-W38');
    await expect(host).toHaveJSProperty('value', '');
  },
);

test(
  'throws when stepped and `step` is "any", as a native input does',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-week-field
          label="Label"
          step="any"
          value="2026-W10"
        ></slab-week-field>`,
    );

    const error = await page
      .locator('slab-week-field')
      .evaluate<string, void, WeekField>((element) => {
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
  'writes the days of each week in its language',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div lang="de">
          <slab-week-field label="Label" value="2026-W01"></slab-week-field>
        </div>`,
    );

    await expect(page.locator('option').nth(1)).toHaveText(
      /Week 1, 29\. Dez\.?\s2025\s–\s4\. Jan\.?\s2026/,
    );
  },
);

test(
  'hides its label visually when `hide-label` is set',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-week-field label="Label" hide-label></slab-week-field>`,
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
        html`<slab-week-field
          label="Label"
          disabled
          readonly
          required
        ></slab-week-field>`,
    );

    const host = page.locator('slab-week-field');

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
      const path = '/src/week-field.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-week-field',
        class extends Component {},
      );

      document.body.innerHTML = `<acme-week-field label='Label'></acme-week-field>`;
    });

    await expect(
      page.locator('acme-week-field'),
    ).toBeInTheCustomElementRegistry('acme-week-field');
  },
);

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-week-field></slab-week-field>`),
    ).rejects.toThrow();
  },
);
