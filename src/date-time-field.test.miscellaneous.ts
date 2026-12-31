import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type DateTimeField from './date-time-field.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
  );

  await expect(
    page.locator('slab-date-time-field'),
  ).toBeInTheCustomElementRegistry('slab-date-time-field');
});

test(
  'can be focused programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
    );

    await callMethod(page.locator('slab-date-time-field'), 'focus');

    await expect(page.locator('[data-test="input"]')).toBeFocused();
  },
);

test(
  'takes its value from the attribute and keeps the attribute as edited',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          value="2026-11-29T09:30"
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    await expect(host).toHaveJSProperty('value', '2026-11-29T09:30');

    await page.locator('[data-test="input"]').fill('2026-11-29T10:45');

    // Like a native input: the attribute is the default value, the property is
    // the current one.
    await expect(host).toHaveJSProperty('value', '2026-11-29T10:45');
    await expect(host).toHaveAttribute('value', '2026-11-29T09:30');
  },
);

test(
  'passes `min`, `max` and `step` to its input',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          max="2026-11-29T17:00"
          min="2026-11-29T09:00"
          step="900"
        ></slab-date-time-field>`,
    );

    const input = page.locator('[data-test="input"]');

    await expect(input).toHaveAttribute('type', 'datetime-local');
    await expect(input).toHaveAttribute('max', '2026-11-29T17:00');
    await expect(input).toHaveAttribute('min', '2026-11-29T09:00');
    await expect(input).toHaveAttribute('step', '900');
  },
);

test(
  'takes a value set programmatically',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
    );

    await setProperty(
      page.locator('slab-date-time-field'),
      'value',
      '2026-11-29T09:30',
    );

    await expect(page.locator('[data-test="input"]')).toHaveValue(
      '2026-11-29T09:30',
    );
  },
);

test(
  'hides its label visually when `hide-label` is set',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          hide-label
        ></slab-date-time-field>`,
    );

    // Hidden visually rather than removed, so it still names its input.
    await expect(page.locator('[part~="label"]')).toHaveCSS(
      'position',
      'absolute',
    );

    await expect(page.locator('[data-test="input"]')).toHaveAccessibleName(
      'Label',
    );
  },
);

test(
  'sets a custom state for each of its states',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          disabled
          readonly
          required
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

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
      const path = '/src/date-time-field.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-date-time-field',
        class extends Component {},
      );

      document.body.innerHTML = `<acme-date-time-field label='Label'></acme-date-time-field>`;
    });

    await expect(
      page.locator('acme-date-time-field'),
    ).toBeInTheCustomElementRegistry('acme-date-time-field');
  },
);

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-date-time-field></slab-date-time-field>`),
    ).rejects.toThrow();
  },
);

test(
  'can be clicked programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    // The click lands on the input rather than the host, which is what makes
    // a `<label for>` pointing at the host work.
    await expect(page.locator('[data-test="input"]')).toDispatchEvents(
      () => callMethod(host, 'click'),
      [{ type: 'click' }],
    );
  },
);

test(
  'takes "any" as a `step`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
    );

    // `step` is a string so that "any" is one of its values.
    await page
      .locator('slab-date-time-field')
      .evaluate<void, void, DateTimeField>((element) => {
        element.step = 'any';
      });

    await expect(page.locator('[data-test="input"]')).toHaveAttribute(
      'step',
      'any',
    );
  },
);

test(
  'reads `valueAsDate` from its value in its time zone',
  { tag: '@miscellaneous' },
  async ({ render, setProperty, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          time-zone="America/New_York"
          value="2026-11-29T09:30"
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    const valueAsDate = () =>
      host.evaluate((element) =>
        (element as DateTimeField).valueAsDate?.toISOString(),
      );

    await expect(valueAsDate()).resolves.toBe('2026-11-29T14:30:00.000Z');

    // Daylight saving time.
    await setProperty(host, 'value', '2026-07-04T09:30:15.250');
    await expect(valueAsDate()).resolves.toBe('2026-07-04T13:30:15.250Z');

    // Clocks went forward at 02:00 on March 8, so 02:30 never happened, and
    // is moved forward by the hour.
    await setProperty(host, 'value', '2026-03-08T02:30');
    await expect(valueAsDate()).resolves.toBe('2026-03-08T07:30:00.000Z');

    // Clocks went back at 02:00 on November 1, so 01:30 happened twice, and
    // is the earlier one.
    await setProperty(host, 'value', '2026-11-01T01:30');
    await expect(valueAsDate()).resolves.toBe('2026-11-01T05:30:00.000Z');

    await setProperty(host, 'timeZone', 'Asia/Kolkata');
    await expect(valueAsDate()).resolves.toBe('2026-10-31T20:00:00.000Z');

    await setProperty(host, 'value', '0001-01-01T00:00');
    await setProperty(host, 'timeZone', 'UTC');
    await expect(valueAsDate()).resolves.toBe('0001-01-01T00:00:00.000Z');

    await setProperty(host, 'value', '');
    await expect(host).toHaveJSProperty('valueAsDate', null);
  },
);

test(
  'sets its value from `valueAsDate` in its time zone',
  { tag: '@miscellaneous' },
  async ({ render, setProperty, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          time-zone="America/New_York"
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    // Milliseconds since the epoch rather than a `Date`, which doesn't survive
    // the trip into the page.
    const setValueAsDate = (milliseconds: number | null) => {
      return host.evaluate((element, milliseconds) => {
        (element as DateTimeField).valueAsDate =
          milliseconds === null ? null : new Date(milliseconds);
      }, milliseconds);
    };

    await setValueAsDate(Date.UTC(2026, 10, 29, 14, 30));
    await expect(host).toHaveJSProperty('value', '2026-11-29T09:30');

    await setValueAsDate(Date.UTC(2026, 6, 4, 13, 30, 15));
    await expect(host).toHaveJSProperty('value', '2026-07-04T09:30:15');

    await setValueAsDate(Date.UTC(2026, 6, 4, 13, 30, 0, 500));
    // Written the shortest way, as a native input writes it.
    await expect(host).toHaveJSProperty('value', '2026-07-04T09:30:00.5');

    await setProperty(host, 'timeZone', 'Asia/Kolkata');
    await setValueAsDate(Date.UTC(2026, 10, 29, 14, 30));
    await expect(host).toHaveJSProperty('value', '2026-11-29T20:00');

    await setValueAsDate(NaN);
    await expect(host).toHaveJSProperty('value', '');

    await setValueAsDate(Date.UTC(2026, 10, 29, 14, 30));
    await setValueAsDate(null);
    await expect(host).toHaveJSProperty('value', '');
  },
);

test(
  "opens its input's picker with `showPicker()`",
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    // The picker itself is browser UI that the page can't see, so the input's
    // method is replaced to observe the call.
    await host.evaluate((element) => {
      const input = element.shadowRoot?.querySelector('input');

      if (input) {
        input.showPicker = () => {
          element.dataset.pickerShown = 'true';
        };
      }
    });

    await callMethod(host, 'showPicker');

    await expect(host).toHaveAttribute('data-picker-shown', 'true');
  },
);

test(
  "uses the browser's time zone by default",
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-time-field label="Label"></slab-date-time-field>`,
    );

    const timeZone = await page.evaluate(
      () => new Intl.DateTimeFormat().resolvedOptions().timeZone,
    );

    await expect(page.locator('slab-date-time-field')).toHaveJSProperty(
      'timeZone',
      timeZone,
    );

    await expect(page.locator('[data-test="time-zone"]')).toHaveValue(timeZone);
  },
);

test(
  'uses the time zone in `time-zone`',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          time-zone="Asia/Tokyo"
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');
    const select = page.locator('[data-test="time-zone"]');

    await expect(host).toHaveJSProperty('timeZone', 'Asia/Tokyo');
    await expect(select).toHaveValue('Asia/Tokyo');

    await setProperty(host, 'timeZone', 'Europe/Paris');
    await expect(select).toHaveValue('Europe/Paris');
  },
);

test(
  "falls back to the browser's time zone for one it doesn't know",
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          time-zone="Mars/Olympus_Mons"
          value="2026-11-29T09:30"
        ></slab-date-time-field>`,
    );

    const timeZone = await page.evaluate(
      () => new Intl.DateTimeFormat().resolvedOptions().timeZone,
    );

    await expect(page.locator('[data-test="time-zone"]')).toHaveValue(timeZone);

    await expect(
      page
        .locator('slab-date-time-field')
        .evaluate((element: DateTimeField) =>
          element.valueAsDate?.toISOString(),
        ),
    ).resolves.toBe(
      await page.evaluate(() => new Date('2026-11-29T09:30').toISOString()),
    );
  },
);

test(
  'lists every time zone the browser knows by default',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          time-zone="Asia/Tokyo"
        ></slab-date-time-field>`,
    );

    // Its own first when the browser lists it under another name.
    const timeZones = await page.evaluate(() => {
      const all = Intl.supportedValuesOf('timeZone');

      return all.includes('Asia/Tokyo') ? all : ['Asia/Tokyo', ...all];
    });

    // Polled, since they're not all there until the browser is idle.
    await expect
      .poll(() => {
        return page
          .locator('[data-test="time-zone"] option')
          .evaluateAll((options: HTMLOptionElement[]) =>
            options.map(({ value }) => value),
          );
      })
      .toStrictEqual(timeZones);
  },
);

test(
  'lists only the time zones in `time-zones`, and its own',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          time-zone="Asia/Tokyo"
          time-zones="America/New_York  Asia/Kolkata Mars/Olympus_Mons"
          value="2026-11-29T09:30"
          lang="en"
        ></slab-date-time-field>`,
    );

    const options = page.locator('[data-test="time-zone"] option');

    // Each with its offset at the value's date. Ones the browser doesn't know
    // are left out.
    await expect(options).toHaveText([
      'Asia/Tokyo (GMT+9)',
      'America/New York (GMT-5)',
      'Asia/Kolkata (GMT+5:30)',
    ]);

    // Daylight saving time.
    await setAttribute(
      page.locator('slab-date-time-field'),
      'time-zones',
      'Asia/Tokyo America/New_York',
    );

    await page
      .locator('slab-date-time-field')
      .evaluate((element: DateTimeField) => {
        element.value = '2026-07-04T09:30';
      });

    await expect(options).toHaveText([
      'Asia/Tokyo (GMT+9)',
      'America/New York (GMT-4)',
    ]);

    // None it knows is the same as none at all.
    await setAttribute(
      page.locator('slab-date-time-field'),
      'time-zones',
      'Mars/Olympus_Mons',
    );

    const count = await page.evaluate(() => {
      const all = Intl.supportedValuesOf('timeZone');

      return all.length + Number(!all.includes('Asia/Tokyo'));
    });

    await expect(options).toHaveCount(count);
  },
);

test(
  'shows offsets in the language of its nearest `lang`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div lang="fr">
          <slab-date-time-field
            label="Label"
            time-zone="America/New_York"
            time-zones="America/New_York"
            value="2026-11-29T09:30"
          ></slab-date-time-field>
        </div>`,
    );

    // As the browser's own `Intl` writes it, which in French is "UTC−5".
    const offset = await page.evaluate(() =>
      new Intl.DateTimeFormat('fr', {
        timeZone: 'America/New_York',
        timeZoneName: 'shortOffset',
      })
        .formatToParts(Date.UTC(2026, 10, 29, 14, 30))
        .filter(({ type }) => type === 'timeZoneName')
        .map(({ value }) => value)
        .join(''),
    );

    expect(offset).not.toBe('GMT-5');

    await expect(page.locator('[data-test="time-zone"] option')).toHaveText(
      `America/New York (${offset})`,
    );
  },
);

test(
  'keeps its value when its time zone changes',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          time-zone="America/New_York"
          value="2026-11-29T09:30"
        ></slab-date-time-field>`,
    );

    const host = page.locator('slab-date-time-field');

    await setProperty(host, 'timeZone', 'Europe/London');

    await expect(host).toHaveJSProperty('value', '2026-11-29T09:30');

    await expect(
      host.evaluate((element: DateTimeField) =>
        element.valueAsDate?.toISOString(),
      ),
    ).resolves.toBe('2026-11-29T09:30:00.000Z');
  },
);

test(
  'labels its select with `time-zone-label`',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-date-time-field
          label="Meeting"
          time-zone-label="Zone"
        ></slab-date-time-field>`,
    );

    const select = page.locator('[data-test="time-zone"]');

    await expect(select).toHaveAccessibleName('Meeting Zone');

    await setAttribute(
      page.locator('slab-date-time-field'),
      'time-zone-label',
      'Fuseau horaire',
    );

    await expect(select).toHaveAccessibleName('Meeting Fuseau horaire');
  },
);

test(
  'renders the current time zone first and the others once the browser is idle',
  { tag: '@miscellaneous' },
  async ({ page, render }) => {
    await page.addInitScript(() => {
      const callbacks: (() => void)[] = [];

      Object.assign(globalThis, {
        requestIdleCallback: (callback: () => void) => {
          callbacks.push(callback);
        },
        runIdleCallbacks: () => {
          for (const callback of callbacks) {
            callback();
          }
        },
      });
    });

    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          time-zone="Asia/Tokyo"
        ></slab-date-time-field>`,
    );

    const select = page.locator('[data-test="time-zone"]');
    const options = select.locator('option');

    await expect(options).toHaveText(['Asia/Tokyo (GMT+9)']);

    const width = await select.evaluate(
      (element) => element.getBoundingClientRect().width,
    );

    await page.evaluate(() => {
      (
        globalThis as unknown as { runIdleCallbacks: () => void }
      ).runIdleCallbacks();
    });

    const count = await page.evaluate(
      () => Intl.supportedValuesOf('timeZone').length,
    );

    await expect(options).toHaveCount(count);
    await expect(select).toHaveValue('Asia/Tokyo');

    // In a browser that can't size it to the current time zone, it's as wide as
    // the longest.
    const isSameWidth = await select.evaluate(
      (element, width) =>
        !CSS.supports('field-sizing', 'content') ||
        element.getBoundingClientRect().width === width,
      width,
    );

    expect(isSameWidth).toBe(true);
  },
);

test(
  'renders every time zone as soon as its select is about to be used',
  { tag: '@miscellaneous' },
  async ({ page, render }) => {
    await page.addInitScript(() => {
      globalThis.requestIdleCallback = () => 0;
    });

    await render(
      () =>
        html`<slab-date-time-field label="First"></slab-date-time-field>
          <slab-date-time-field label="Second"></slab-date-time-field>`,
    );

    const selects = page.locator('[data-test="time-zone"]');

    await expect(selects.first().locator('option')).toHaveCount(1);
    await expect(selects.last().locator('option')).toHaveCount(1);

    // Counted as each event ends, since the browser opens its list then.
    const counts = await selects.evaluateAll((elements) => {
      const [first, second] = elements as HTMLSelectElement[];

      first?.focus();
      second?.dispatchEvent(new PointerEvent('pointerdown'));

      return [first?.options.length ?? 0, second?.options.length ?? 0];
    });

    expect(counts[0]).toBeGreaterThan(100);
    expect(counts[1]).toBe(counts[0]);
  },
);

test(
  "doesn't change its select's width when `time-zones` is empty",
  { tag: '@miscellaneous' },
  async ({ page, render }) => {
    await page.addInitScript(() => {
      globalThis.requestIdleCallback = () => 0;
    });

    await render(
      () =>
        html`<slab-date-time-field
          label="Label"
          time-zone="Asia/Tokyo"
          time-zones=""
        ></slab-date-time-field>`,
    );

    const select = page.locator('[data-test="time-zone"]');
    const options = select.locator('option');

    await expect(options).toHaveText(['Asia/Tokyo (GMT+9)']);

    const width = await select.evaluate(
      (element) => element.getBoundingClientRect().width,
    );

    await select.focus();
    await expect(options).not.toHaveCount(1);

    // In a browser that can't size it to the current time zone, it's as wide as
    // the longest.
    const isSameWidth = await select.evaluate(
      (element, width) =>
        !CSS.supports('field-sizing', 'content') ||
        element.getBoundingClientRect().width === width,
      width,
    );

    expect(isSameWidth).toBe(true);
  },
);
