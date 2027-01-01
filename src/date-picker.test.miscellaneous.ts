import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type DatePicker from './date-picker.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-date-picker label="Label"></slab-date-picker>`);

  await expect(page.locator('slab-date-picker')).toBeInTheCustomElementRegistry(
    'slab-date-picker',
  );
});

test(
  'opens and closes its calendar via `showPicker()` and `hidePicker()`',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-date-picker
          label="Label"
          value="2026-09-28"
        ></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');

    await host.evaluate((element) => {
      const events: string[] = [];

      element.addEventListener('toggle', (event) => {
        if (event instanceof ToggleEvent) {
          events.push(`${event.oldState} ${event.newState}`);
          element.dataset.events = events.join(', ');
        }
      });
    });

    // Unlike the native input's, it needs no user gesture.
    await callMethod(host, 'showPicker');

    await expect(page.locator('[data-test="popover"]')).toBeVisible();
    await expect(page.locator('[data-date="2026-09-28"]')).toBeFocused();

    // Again, while it's already open, which does nothing.
    await callMethod(host, 'showPicker');

    await callMethod(host, 'hidePicker');

    await expect(page.locator('[data-test="popover"]')).toBeHidden();

    await expect(host).toHaveAttribute(
      'data-events',
      'closed open, open closed',
    );
  },
);

test(
  'opens and closes its calendar when `open` is set',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-date-picker label="Label" open></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');

    await expect(page.locator('[data-test="popover"]')).toBeVisible();

    await setProperty(host, 'open', false);
    await expect(page.locator('[data-test="popover"]')).toBeHidden();

    await setProperty(host, 'open', true);
    await expect(page.locator('[data-test="popover"]')).toBeVisible();
    await expect(host).toHaveAttribute('open');
  },
);

test(
  'reflects `open` as its calendar opens and closes',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-picker label="Label"></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');

    await page.locator('[data-test="button"]').click();
    await expect(host).toHaveAttribute('open');

    await page.keyboard.press('Escape');
    await expect(host).not.toHaveAttribute('open');
  },
);

test(
  'opens its calendar on the side and alignment given by `placement` and `align`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div
          style="display: grid; place-items: center; block-size: 100vh;"
        >
          <slab-date-picker align="end" label="Label" placement="top" open>
          </slab-date-picker>
        </div>`,
    );

    const field = await page.locator('[part="control"]').boundingBox();
    const popover = await page.locator('[data-test="popover"]').boundingBox();

    expect(
      field &&
        popover &&
        popover.y + popover.height <= field.y + 1 &&
        Math.round(popover.x + popover.width - (field.x + field.width)) === 0,
    ).toBe(true);
  },
);

test(
  'stays closed when `open` is set while it is disabled',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-date-picker label="Label" disabled open></slab-date-picker>`,
    );

    await expect(page.locator('[data-test="popover"]')).toBeHidden();
    await expect(page.locator('slab-date-picker')).not.toHaveAttribute('open');
  },
);

test(
  'leaves focus where it is when its calendar closes without it',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-date-picker label="Label"></slab-date-picker>
          <button>Elsewhere</button>`,
    );

    const host = page.locator('slab-date-picker');

    await callMethod(host, 'showPicker');

    // Opening it focuses a day once the calendar has rendered, so focus is
    // moved away only after that, or the day would take it back.
    await expect(page.locator('[data-date][tabindex="0"]')).toBeFocused();

    await page.getByRole('button', { name: 'Elsewhere' }).focus();
    await callMethod(host, 'hidePicker');

    await expect(page.getByRole('button', { name: 'Elsewhere' })).toBeFocused();
  },
);

test(
  'throws from `showPicker()` while disabled or readonly, as a native input does',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-date-picker label="Label" disabled></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');

    const errorName = () =>
      host.evaluate<string | undefined, void, DatePicker>((element) => {
        try {
          element.showPicker();
        } catch (error) {
          return error instanceof DOMException ? error.name : undefined;
        }

        return;
      });

    await expect(page.locator('[data-test="button"]')).toBeDisabled();
    expect(await errorName()).toBe('InvalidStateError');
    await expect(page.locator('[data-test="popover"]')).toBeHidden();

    await setProperty(host, 'disabled', false);
    await setProperty(host, 'readonly', true);

    await expect(page.locator('[data-test="button"]')).toBeDisabled();
    expect(await errorName()).toBe('InvalidStateError');
    await expect(page.locator('[data-test="popover"]')).toBeHidden();
  },
);

test(
  'throws from `showPicker()` without a user gesture, as a native input does',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-picker label="Label"></slab-date-picker>`,
    );

    // Playwright's \`evaluate()\` counts as a user gesture in some browsers, so
    // the page is told there's been none.
    const errorName = await page
      .locator('slab-date-picker')
      .evaluate<string | undefined, void, DatePicker>((element) => {
        Object.defineProperty(navigator, 'userActivation', {
          value: { hasBeenActive: false, isActive: false },
        });

        try {
          element.showPicker();
        } catch (error) {
          return error instanceof DOMException ? error.name : undefined;
        }

        return;
      });

    expect(errorName).toBe('NotAllowedError');
    await expect(page.locator('[data-test="popover"]')).toBeHidden();
  },
);

test(
  'closes its calendar when disabled while it is open',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`<slab-date-picker label="Label"></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');

    await callMethod(host, 'showPicker');
    await expect(page.locator('[data-test="popover"]')).toBeVisible();

    await setProperty(host, 'disabled', true);

    await expect(page.locator('[data-test="popover"]')).toBeHidden();
  },
);

test(
  'passes `min`, `max`, `calendar`, `week-start`, its value and its language to its calendar',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div lang="fr">
          <slab-date-picker
            label="Label"
            max="2026-09-30"
            min="2026-09-10"
            value="2026-09-28"
            calendar="hebrew"
            week-start="1"
            open
          ></slab-date-picker>
        </div>`,
    );

    const calendar = page.locator('[data-test="calendar"]');

    await expect(calendar).toHaveAttribute('max', '2026-09-30');
    await expect(calendar).toHaveAttribute('min', '2026-09-10');
    await expect(calendar).toHaveAttribute('calendar', 'hebrew');
    await expect(calendar).toHaveAttribute('week-start', '1');
    await expect(calendar).toHaveAttribute('lang', 'fr');
    await expect(calendar).toHaveJSProperty('value', '2026-09-28');
  },
);

test(
  'shows a value set programmatically in its calendar',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`<slab-date-picker label="Label"></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');

    await setProperty(host, 'value', '2027-02-14');
    await callMethod(host, 'showPicker');

    await expect(page.locator('[data-date="2027-02-14"]')).toBeFocused();
  },
);

test(
  'can be extended and registered under another tag name',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    await page.evaluate(async () => {
      // In a variable rather than written inline: TypeScript resolves a
      // literal specifier as a module, and this is a path the dev server
      // serves rather than one TypeScript can resolve.
      const path = '/src/date-picker.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-date-picker',
        class extends Component {},
      );

      document.body.innerHTML = `<acme-date-picker label='Label'></acme-date-picker>`;
    });

    await expect(
      page.locator('acme-date-picker'),
    ).toBeInTheCustomElementRegistry('acme-date-picker');
  },
);

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-date-picker></slab-date-picker>`),
    ).rejects.toThrow();
  },
);

test(
  'dispatches "beforetoggle", and stays closed when it\'s cancelled',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-picker label="Label"></slab-date-picker>`,
    );

    const events = await page
      .locator('slab-date-picker')
      .evaluate(async (element: HTMLElement & { open: boolean }) => {
        const events: string[] = [];
        let isCancelling = true;

        element.addEventListener('beforetoggle', (event) => {
          const { cancelable, newState } = event as ToggleEvent;

          events.push(`beforetoggle ${newState} ${String(cancelable)}`);

          if (isCancelling) {
            event.preventDefault();
          }
        });

        element.addEventListener('toggle', (event) => {
          events.push(`toggle ${(event as ToggleEvent).newState}`);
        });

        // In the page, where `evaluate()` runs it, so it can't move out.
        // eslint-disable-next-line unicorn/consistent-function-scoping
        const settle = () => {
          return new Promise((resolve) => setTimeout(resolve, 100));
        };

        element.open = true;
        await settle();
        events.push(`open ${String(element.open)}`);

        isCancelling = false;
        element.open = true;
        await settle();
        events.push(`open ${String(element.open)}`);

        element.open = false;
        await settle();
        events.push(`open ${String(element.open)}`);

        return events;
      });

    expect(events).toStrictEqual([
      'beforetoggle open true',
      'open false',
      'beforetoggle open true',
      'toggle open',
      'open true',
      'beforetoggle closed false',
      'toggle closed',
      'open false',
    ]);
  },
);

test(
  "matches `:state(open)` while it's open",
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-date-picker label="Label" open></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');

    await expect
      .poll(() => host.evaluate((element) => element.matches(':state(open)')))
      .toBe(true);

    await setProperty(host, 'open', false);

    await expect
      .poll(() => host.evaluate((element) => element.matches(':state(open)')))
      .toBe(false);
  },
);

test(
  'passes `months` and `isDateUnavailable` to its calendar, and exports its parts',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-date-picker
          label="Label"
          months="2"
          value="2026-09-28"
          .isDateUnavailable=${(date: string) => date === '2026-10-02'}
        ></slab-date-picker>`,
    );

    await callMethod(page.locator('slab-date-picker'), 'showPicker');

    const calendar = page.locator('[data-test="calendar"]');

    await expect(calendar).toHaveAttribute('months', '2');
    await expect(page.getByRole('grid')).toHaveCount(2);

    await expect(page.locator('[data-date="2026-10-02"]')).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    const exported = await calendar.getAttribute('exportparts');

    for (const part of ['month', 'month-heading', 'months', 'unavailable']) {
      expect(exported?.split(', ')).toContain(part);
    }
  },
);

test(
  'renders its Calendar from a registry of its own, with nothing registered globally',
  { tag: '@miscellaneous' },
  async ({ callMethod, page }) => {
    await page.goto(viteUrl);

    const isSupported = await page.evaluate(() => {
      try {
        new CustomElementRegistry();
        return true;
      } catch {
        return false;
      }
    });

    // Where scoped registries aren't supported, its Calendar is the global
    // registry's, as the test below has it.
    test.skip(
      !isSupported,
      'Scoped custom element registries are unsupported.',
    );

    await page.evaluate(async () => {
      // In a variable rather than written inline: TypeScript resolves a
      // literal specifier as a module, and this is a path the dev server
      // serves rather than one TypeScript can resolve.
      const path = '/src/date-picker.class.ts';

      const { default: Picker } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define('acme-date-picker', Picker);

      document.body.innerHTML = `<acme-date-picker label='Label' value='2026-09-28'></acme-date-picker>`;
    });

    await callMethod(page.locator('acme-date-picker'), 'showPicker');

    await expect(page.locator('[data-date="2026-09-28"]')).toBeFocused();

    expect(
      await page.evaluate(() => window.customElements.get('slab-calendar')),
    ).toBeUndefined();
  },
);

test(
  'renders its Calendar from the global registry where scoped registries are unsupported',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await page.addInitScript(() => {
      window.CustomElementRegistry = class {
        constructor() {
          throw new TypeError('Illegal constructor');
        }
      } as unknown as typeof CustomElementRegistry;
    });

    await render(
      () =>
        html`<slab-date-picker
          label="Label"
          value="2026-09-28"
        ></slab-date-picker>`,
    );

    await callMethod(page.locator('slab-date-picker'), 'showPicker');

    await expect(page.locator('[data-date="2026-09-28"]')).toBeFocused();

    const isGlobal = await page
      .locator('slab-date-picker')
      .evaluate(
        (element) =>
          element.shadowRoot?.querySelector('[part="calendar"]')
            ?.constructor === window.customElements.get('slab-calendar'),
      );

    expect(isGlobal).toBe(true);
  },
);

test(
  'closes when it is moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-picker label="Label" open></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');

    await expect(host).toHaveJSProperty('open', true);

    await host.evaluate((element) => {
      const section = document.createElement('section');
      document.body.append(section);
      section.append(element);
    });

    await expect(host).toHaveJSProperty('open', false);
  },
);

test(
  "doesn't render its calendar until it's first opened",
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-date-picker label="Label"></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');
    const calendar = page.locator('[data-test="calendar"]');

    await expect(calendar).toHaveCount(0);

    // A cancelled opening isn't one.
    await host.evaluate((element) => {
      element.addEventListener(
        'beforetoggle',
        (event) => {
          event.preventDefault();
        },
        { once: true },
      );
    });

    await page.locator('[data-test="button"]').click();
    await expect(calendar).toHaveCount(0);

    await page.locator('[data-test="button"]').click();
    await expect(calendar).toBeVisible();

    await setProperty(host, 'open', false);
    await expect(calendar).toBeHidden();
    await expect(calendar).toHaveCount(1);
  },
);

test(
  'opens when a "beforetoggle" listener sets `open`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    const errors: Error[] = [];

    page.on('pageerror', (error) => {
      errors.push(error);
    });

    await render(
      () =>
        html`<slab-date-picker label="Label"></slab-date-picker>
          <button data-test="show" type="button">Show</button>`,
    );

    const host = page.locator('slab-date-picker');

    await host.evaluate((element: DatePicker) => {
      element.addEventListener('beforetoggle', (event) => {
        element.open = event.newState === 'open';
      });

      document
        .querySelector('[data-test="show"]')
        ?.addEventListener('click', () => {
          element.showPicker();
        });
    });

    await page.locator('[data-test="show"]').click();

    await expect(page.locator('[data-test="calendar"]')).toBeVisible();
    await expect(page.locator('slab-date-picker:state(open)')).toHaveCount(1);
    await expect(host).toHaveJSProperty('open', true);
    expect(errors).toStrictEqual([]);
  },
);

test(
  'opens from its button when a "beforetoggle" listener sets `open`',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    const errors: Error[] = [];

    page.on('pageerror', (error) => {
      errors.push(error);
    });

    await render(
      () => html`<slab-date-picker label="Label"></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');
    const calendar = page.locator('[data-test="calendar"]');

    await host.evaluate((element: DatePicker) => {
      element.addEventListener('beforetoggle', (event) => {
        element.open = event.newState === 'open';
      });
    });

    await page.locator('[data-test="button"]').click();

    await expect(calendar).toBeVisible();
    await expect(page.locator('slab-date-picker:state(open)')).toHaveCount(1);
    await expect(host).toHaveJSProperty('open', true);

    await setProperty(host, 'open', false);
    await expect(calendar).toBeHidden();
    await expect(page.locator('slab-date-picker:state(open)')).toHaveCount(0);

    await setProperty(host, 'open', true);
    await expect(calendar).toBeVisible();
    expect(errors).toStrictEqual([]);
  },
);

test(
  'opens after being removed while it was opening',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-date-picker label="Label"></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');

    await host.evaluate((element: DatePicker) => {
      const parent = element.parentElement;

      element.addEventListener(
        'beforetoggle',
        () => {
          element.remove();

          setTimeout(() => {
            parent?.append(element);
          }, 0);
        },
        { once: true },
      );
    });

    await page.locator('[data-test="button"]').click();
    await expect(host).toHaveJSProperty('open', false);

    await setProperty(host, 'open', true);
    await expect(page.locator('[data-test="calendar"]')).toBeVisible();
  },
);

test(
  'closes when a "beforetoggle" listener makes it readonly',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-picker label="Label"></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');

    await host.evaluate((element: DatePicker) => {
      element.addEventListener('beforetoggle', (event) => {
        if (event.newState === 'open') {
          element.open = true;
          element.readonly = true;
        }
      });

      element.addEventListener('toggle', (event) => {
        element.dataset.toggled = event.newState;
      });
    });

    await page.locator('[data-test="button"]').click();

    await expect(host).toHaveAttribute('data-toggled', 'closed');
    await expect(host).toHaveJSProperty('open', false);
    await expect(page.locator('[data-test="calendar"]')).toBeHidden();
    await expect(page.locator('slab-date-picker:state(open)')).toHaveCount(0);
  },
);

test(
  'opens when a "beforetoggle" listener moves it and sets `open`',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    const errors: Error[] = [];

    page.on('pageerror', (error) => {
      errors.push(error);
    });

    await render(
      () => html`<slab-date-picker label="Label"></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');

    await host.evaluate((element: DatePicker) => {
      element.addEventListener(
        'beforetoggle',
        () => {
          document.body.append(element);
          element.open = true;
        },
        { once: true },
      );
    });

    await setProperty(host, 'open', true);

    await expect(page.locator('[data-test="calendar"]')).toBeVisible();
    await expect(page.locator('slab-date-picker:state(open)')).toHaveCount(1);
    await expect(host).toHaveJSProperty('open', true);

    expect(errors).toStrictEqual([]);
  },
);

test(
  'stays closed when a "beforetoggle" listener sets `open` and cancels',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    const errors: Error[] = [];

    page.on('pageerror', (error) => {
      errors.push(error);
    });

    await render(
      () => html`<slab-date-picker label="Label"></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');

    await host.evaluate((element: DatePicker) => {
      element.addEventListener(
        'beforetoggle',
        (event) => {
          event.preventDefault();
          element.open = true;
        },
        { once: true },
      );
    });

    const button = page.locator('[data-test="button"]');

    await button.click();

    await expect(host).toHaveJSProperty('open', false);
    await expect(page.locator('slab-date-picker:state(open)')).toHaveCount(0);

    await button.click();

    await expect(page.locator('[data-test="calendar"]')).toBeVisible();
    expect(errors).toStrictEqual([]);
  },
);

test(
  'dispatches "toggle" when it closes and a "beforetoggle" listener sets `open`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-picker label="Label"></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');

    await host.evaluate((element: DatePicker) => {
      element.addEventListener('beforetoggle', (event) => {
        element.open = event.newState === 'open';
      });
    });

    await expect(host).toDispatchEvents(
      () => page.locator('[data-test="button"]').click(),
      [{ type: 'toggle' }],
    );

    await expect(host).toDispatchEvents(
      () => page.mouse.click(1, 1),
      [{ type: 'toggle' }],
    );

    await expect(page.locator('[data-test="popover"]')).toBeHidden();
    await expect(host).toHaveJSProperty('open', false);
    await expect(page.locator('slab-date-picker:state(open)')).toHaveCount(0);
  },
);

test(
  'dispatches "toggle" when it closes and a "beforetoggle" listener makes it readonly',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-picker label="Label"></slab-date-picker>`,
    );

    const host = page.locator('slab-date-picker');

    await host.evaluate((element: DatePicker) => {
      element.addEventListener('beforetoggle', (event) => {
        element.readonly = event.newState === 'closed';
      });
    });

    await expect(host).toDispatchEvents(
      () => page.locator('[data-test="button"]').click(),
      [{ type: 'toggle' }],
    );

    await expect(host).toDispatchEvents(
      () => page.mouse.click(1, 1),
      [{ type: 'toggle' }],
    );

    await expect(page.locator('[data-test="popover"]')).toBeHidden();
  },
);

test(
  'does not match `:state(open)` after being removed while open',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-date-picker label="Label" open></slab-date-picker>`,
    );

    await expect(page.locator('slab-date-picker:state(open)')).toHaveCount(1);

    await page
      .locator('slab-date-picker')
      .evaluate(async (element: DatePicker) => {
        const parent = element.parentElement;

        element.remove();
        await element.updateComplete;
        parent?.append(element);
      });

    await expect(page.locator('slab-date-picker')).toHaveJSProperty(
      'open',
      false,
    );

    await expect(page.locator('slab-date-picker:state(open)')).toHaveCount(0);
  },
);
