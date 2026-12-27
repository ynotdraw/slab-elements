import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type Combobox from './combobox.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-combobox label="Label">
        <slab-option>One</slab-option>
      </slab-combobox>`,
  );

  await expect(page.locator('slab-combobox')).toBeInTheCustomElementRegistry(
    'slab-combobox',
  );
});

test(
  'can be focused programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Label">
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    await callMethod(page.locator('slab-combobox'), 'focus');

    await expect(page.getByRole('combobox')).toBeFocused();
  },
);

test(
  'shows its selected option when its value is set',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-combobox label="Label" value="two">
          <slab-option value="one">One</slab-option>
          <slab-option value="two">Two</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');
    const options = page.locator('slab-option');

    await expect(page.getByRole('combobox')).toHaveValue('Two');
    await expect(host).toHaveJSProperty('selectedOption.value', 'two');
    await expect(options.nth(1)).toHaveJSProperty('selected', true);

    // Programmatic changes dispatch nothing, the way they don't natively.
    await expect(host).not.toDispatchEvents(
      () => setProperty(host, 'value', 'one'),
      [{ type: 'input' }, { type: 'change' }],
    );

    await expect(page.getByRole('combobox')).toHaveValue('One');
    await expect(options.nth(0)).toHaveJSProperty('selected', true);
    await expect(options.nth(1)).toHaveJSProperty('selected', false);

    // One that matches no option is shown as it is.
    await setProperty(host, 'value', 'other');

    await expect(page.getByRole('combobox')).toHaveValue('other');
    await expect(host).toHaveJSProperty('selectedOption', null);
  },
);

test(
  'gives precedence to its value over a selected option',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Label" value="one">
          <slab-option value="one">One</slab-option>
          <slab-option value="two" selected>Two</slab-option>
        </slab-combobox>`,
    );

    await expect(page.locator('slab-combobox')).toHaveJSProperty(
      'value',
      'one',
    );
  },
);

test(
  'keeps its input in step with options that are added or renamed',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-combobox label="Label" value="two">
          <slab-option value="one">One</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    await expect(page.getByRole('combobox')).toHaveValue('two');

    await host.evaluate((element) => {
      element.insertAdjacentHTML(
        'beforeend',
        `<slab-option value="two">Two</slab-option>`,
      );
    });

    await expect(page.getByRole('combobox')).toHaveValue('Two');

    await setProperty(page.locator('slab-option').nth(1), 'label', 'Second');

    await expect(page.getByRole('combobox')).toHaveValue('Second');
  },
);

test(
  'leaves what is being typed alone when its options change',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-combobox label="Label" value="one">
          <slab-option value="one">One</slab-option>
        </slab-combobox>`,
    );

    await page.getByRole('combobox').fill('On');
    await setProperty(page.locator('slab-option'), 'label', 'First');

    await expect(page.getByRole('combobox')).toHaveValue('On');
  },
);

test(
  'filters with its `filter`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Label">
          <slab-option>Apple</slab-option>
          <slab-option>Grape</slab-option>
        </slab-combobox>`,
    );

    await page
      .locator('slab-combobox')
      .evaluate<void, void, Combobox>((element) => {
        element.filter = (option, query) => {
          return option.text.toLowerCase().startsWith(query.toLowerCase());
        };
      });

    await page.getByRole('combobox').pressSequentially('ap');

    await expect(page.locator('slab-option').nth(0)).toBeVisible();
    await expect(page.locator('slab-option').nth(1)).toBeHidden();
  },
);

test(
  'can be opened and closed programmatically',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-combobox label="Label" open>
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    await expect(page.getByRole('listbox')).toBeVisible();

    expect(
      await host.evaluate((element) => element.matches(':state(open)')),
    ).toBe(true);

    await setProperty(host, 'open', false);

    await expect(page.getByRole('listbox')).toBeHidden();
  },
);

test(
  'stays closed when disabled or empty',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-combobox label="Label" open>
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    await expect(page.getByRole('listbox')).toBeVisible();

    // Nothing matches, so there's nothing to show.
    await page.getByRole('combobox').fill('z');
    await setProperty(host, 'open', true);

    await expect(host).toHaveJSProperty('open', false);

    await page.getByRole('combobox').fill('');
    await setProperty(host, 'open', true);
    await expect(page.getByRole('listbox')).toBeVisible();

    await setProperty(host, 'disabled', true);

    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(host).toHaveJSProperty('open', false);
  },
);

test(
  'can have its active option set programmatically',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Label" open>
          <slab-option>One</slab-option>
          <slab-option>Two</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    await host.evaluate<void, void, Combobox>((element) => {
      element.activeOption = element.options.at(1) ?? null;
    });

    await expect(host).toHaveJSProperty('activeOption.textContent', 'Two');

    // One that isn't its own can't be.
    await host.evaluate<void, void, Combobox>((element) => {
      element.activeOption = document.createElement('slab-option');
    });

    await expect(host).toHaveJSProperty('activeOption', null);
  },
);

test(
  'drops its active option when it is filtered out',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Label">
          <slab-option>One</slab-option>
          <slab-option>Two</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    await page.getByRole('combobox').pressSequentially('o');
    await page.keyboard.press('ArrowDown');

    await expect(host).toHaveJSProperty('activeOption.textContent', 'One');

    // Filtered by a new `filter` rather than by typing, which would clear it
    // anyway.
    await host.evaluate<void, void, Combobox>((element) => {
      element.filter = () => false;
    });

    await expect(host).toHaveJSProperty('activeOption', null);
  },
);

test(
  'sets `:state(disabled)` and disables its options when disabled',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Label" disabled>
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    expect(
      await host.evaluate((element) => element.matches(':state(disabled)')),
    ).toBe(true);

    await expect(page.locator('slab-option')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
);

test(
  'opens on the side given by `placement`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div style="padding-block-start: 300px">
          <slab-combobox label="Label" placement="top" open>
            <slab-option>One</slab-option>
          </slab-combobox>
        </div>`,
    );

    const input = await page.getByRole('combobox').boundingBox();
    const listbox = await page.getByRole('listbox').boundingBox();

    expect(listbox && input && listbox.y < input.y).toBe(true);
  },
);

test(
  'lines its listbox up with the end of the input given `align="end"`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div
          style="display: grid; place-items: center; block-size: 100vh;"
        >
          <slab-combobox align="end" label="Label" open>
            <slab-option>One</slab-option>
          </slab-combobox>
        </div>`,
    );

    const input = await page.getByRole('combobox').boundingBox();
    const listbox = await page.getByRole('listbox').boundingBox();

    expect(
      input &&
        listbox &&
        Math.round(listbox.x + listbox.width - (input.x + input.width)),
    ).toBe(0);
  },
);

test(
  'ignores options that are not its children',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-combobox label="Label">
          <slab-option value="one">
            One
            <slab-option value="nested">Nested</slab-option>
          </slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    await setProperty(page.locator('slab-option').nth(1), 'disabled', true);

    await expect(host).toHaveJSProperty('options.length', 1);
  },
);

// Slab ships no styles, so restyling means subclassing: a consumer extends
// the class, sets `styles`, and registers the subclass under a tag of their
// own. The functional styles survive the subclass's own.
test(
  'can be extended and registered under another tag name',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    await page.evaluate(async () => {
      // In a variable rather than written inline: TypeScript resolves a
      // literal specifier as a module, and this is a path the dev server
      // serves rather than one TypeScript can resolve.
      const path = '/src/combobox.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define('acme-combobox', class extends Component {});

      document.body.innerHTML = `<acme-combobox label='Label'><slab-option value='one'>One</slab-option></acme-combobox>`;
    });

    await expect(page.locator('acme-combobox')).toBeInTheCustomElementRegistry(
      'acme-combobox',
    );
  },
);

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(
        () =>
          html`<slab-combobox>
            <slab-option>One</slab-option>
          </slab-combobox>`,
      ),
    ).rejects.toThrow();
  },
);

test(
  'throws when its default slot is the wrong type',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(
        () =>
          html`<slab-combobox label="Label">
            <option>One</option>
          </slab-combobox>`,
      ),
    ).rejects.toThrow();
  },
);

// Filtering sets `hidden` on the Options that don't match, and a consumer's
// `display` on an Option beats both its own `:host` styles and Combobox's
// `::slotted()` ones unless they're important.
test(
  'hides the Options it filters out even when they are given a `display`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-option {
              display: flex;
            }
          </style>
          <slab-combobox label="Label">
            <slab-option value="one">One</slab-option>
            <slab-option value="two">Two</slab-option>
          </slab-combobox>`,
    );

    await page.getByRole('combobox').fill('tw');

    await expect(page.getByRole('option', { name: 'Two' })).toBeVisible();
    await expect(page.locator('slab-option[value="one"]')).toBeHidden();
  },
);

test(
  'selects the options of its `values` when `multiple`',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-combobox label="Label" multiple>
          <slab-option value="one">One</slab-option>
          <slab-option value="two">Two</slab-option>
          <slab-option value="three">Three</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');
    const options = page.locator('slab-option');

    await setProperty(host, 'values', ['three', 'one']);

    await expect(options.nth(0)).toHaveJSProperty('selected', true);
    await expect(options.nth(1)).toHaveJSProperty('selected', false);
    await expect(options.nth(2)).toHaveJSProperty('selected', true);
    await expect(host).toHaveJSProperty('value', 'three');

    // In the order they were chosen.
    await expect(page.getByRole('button')).toHaveText(['Three', 'One']);

    const selected = await host.evaluate<string[], void, Combobox>(
      (element) => {
        return element.selectedOptions.map(({ value }) => value);
      },
    );

    expect(selected).toStrictEqual(['three', 'one']);

    // Setting `value` leaves only that one.
    await setProperty(host, 'value', 'two');

    await expect(host).toHaveJSProperty('values', ['two']);

    await setProperty(host, 'value', '');

    await expect(host).toHaveJSProperty('values', []);

    // The input is left for typing.
    await expect(page.getByRole('combobox')).toHaveValue('');
  },
);

test(
  'names its tags with `removeLabel`',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-combobox label="Label" multiple>
          <slab-option value="one" selected>One</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    await host.evaluate<void, void, Combobox>((element) => {
      element.removeLabel = (text) => `Quitar ${text}`;
    });

    await expect(
      page.getByRole('button', { name: 'Quitar One' }),
    ).toBeVisible();

    await setProperty(host, 'disabled', true);

    await expect(
      page.getByRole('button', { name: 'Quitar One' }),
    ).toBeDisabled();
  },
);

test(
  'renders only the options in view when virtual',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-combobox::part(listbox) {
              max-block-size: 200px;
              padding: 0;
            }

            slab-option {
              block-size: 20px;
            }
          </style>

          <slab-combobox label="Label" virtual>
            ${Array.from({ length: 1000 }, (_, index) => {
              return html`<slab-option>Option ${index}</slab-option>`;
            })}
          </slab-combobox>`,
    );

    await page.getByRole('combobox').click();

    await expect(page.getByRole('option', { name: 'Option 0' })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Option 999' })).toBeHidden();
    expect(await page.getByRole('option').count()).toBeLessThan(30);

    expect(
      await page.getByRole('listbox').evaluate(({ scrollHeight }) => {
        return scrollHeight;
      }),
    ).toBe(20_000);
  },
);

test(
  'renders the options that match what is typed when virtual',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-combobox::part(listbox) {
              max-block-size: 200px;
            }

            slab-option {
              block-size: 20px;
            }
          </style>

          <slab-combobox label="Label" virtual>
            <slab-option-group label="Group">
              ${Array.from({ length: 1000 }, (_, index) => {
                return html`<slab-option>Option ${index}</slab-option>`;
              })}
            </slab-option-group>
          </slab-combobox>`,
    );

    const listbox = page.getByRole('listbox');

    await page.getByRole('combobox').fill('99');

    // 99, 199 and so on, and 990 to 999.
    await expect(
      page.getByRole('option', { name: 'Option 99', exact: true }),
    ).toBeVisible();

    await expect(
      page.getByRole('option', { name: 'Option 99', exact: true }),
    ).toHaveAttribute('aria-setsize', '19');

    await listbox.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });

    await expect(
      page.getByRole('option', { name: 'Option 999' }),
    ).toBeInViewport();

    await expect(
      page.getByRole('option', { name: 'Option 999' }),
    ).toHaveAttribute('aria-posinset', '19');

    // Nothing left, and so nothing to render.
    await page.getByRole('combobox').fill('Nothing');

    await expect(page.locator('slab-combobox')).toHaveJSProperty('open', false);
    await expect(listbox).toBeHidden();

    await page.getByRole('combobox').fill('');
    await page.keyboard.press('ArrowDown');

    await expect(page.getByRole('option', { name: 'Option 0' })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Option 999' })).toBeHidden();
  },
);

test(
  'dispatches "toggle" when it opens and closes',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-combobox label="Label">
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    await host.evaluate((element) => {
      const events: string[] = [];

      element.addEventListener('toggle', (event) => {
        if (event instanceof ToggleEvent && event.target === element) {
          events.push(`${event.oldState} ${event.newState}`);
          element.dataset.events = events.join(', ');
        }
      });
    });

    await setProperty(host, 'open', true);
    await expect(host).toHaveAttribute('data-events', 'closed open');

    await setProperty(host, 'open', false);

    await expect(host).toHaveAttribute(
      'data-events',
      'closed open, open closed',
    );
  },
);

test(
  'sets `:state(readonly)` when read-only',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-combobox label="Label" readonly>
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    const isReadonly = () => {
      return host.evaluate((element) => element.matches(':state(readonly)'));
    };

    expect(await isReadonly()).toBe(true);

    await setProperty(host, 'readonly', false);

    expect(await isReadonly()).toBe(false);
  },
);

test(
  'opens and closes with `show()` and `hide()`',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Label">
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    await expect(host).toDispatchEvents(
      () => callMethod(host, 'show'),
      [{ type: 'toggle', bubbles: false, cancelable: false, composed: false }],
    );

    await expect(page.getByRole('listbox')).toBeVisible();

    await callMethod(host, 'hide');

    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(host).toHaveJSProperty('open', false);
  },
);

test(
  'does not open with `show()` when disabled',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Label" disabled>
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    await callMethod(host, 'show');

    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(host).toHaveJSProperty('open', false);
  },
);

test(
  'dispatches "beforetoggle", and stays closed when it\'s cancelled',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Label">
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const events = await page
      .locator('slab-combobox')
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
  "only opens or only closes when `toggle()` is forced, and returns whether it's open",
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Label">
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const results = await page
      .locator('slab-combobox')
      .evaluate<[boolean, boolean][], void, Combobox>((element) => {
        return [true, true, false, false, undefined, undefined].map((force) => [
          element.toggle(force),
          element.open,
        ]);
      });

    expect(results).toStrictEqual([
      [true, true],
      [true, true],
      [false, false],
      [false, false],
      [true, true],
      [false, false],
    ]);
  },
);

test(
  'returns false from `toggle()` when "beforetoggle" keeps it closed',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Label">
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const results = await page
      .locator('slab-combobox')
      .evaluate<[boolean, boolean], void, Combobox>((element) => {
        element.addEventListener('beforetoggle', (event) => {
          event.preventDefault();
        });

        return [element.toggle(), element.open];
      });

    expect(results).toStrictEqual([false, false]);
  },
);

test(
  "returns false from `toggle()` while it's disabled",
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-combobox disabled label="Label">
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const results = await page
      .locator('slab-combobox')
      .evaluate<[boolean, boolean], void, Combobox>((element) => {
        return [element.toggle(true), element.open];
      });

    expect(results).toStrictEqual([false, false]);
  },
);

test(
  'opens via `toggle()` before it is rendered, once it is',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    // Rendered so it's defined, for the one below that isn't rendered yet.
    await render(
      () =>
        html`<slab-combobox label="Label">
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const results = await page.evaluate(() => {
      const element = document.createElement('slab-combobox') as Combobox;

      return [element.toggle(), element.open];
    });

    expect(results).toStrictEqual([true, true]);
  },
);

test(
  'opens via `showPicker()`',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Label">
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    await callMethod(host, 'showPicker');

    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(host).toHaveAttribute('open');

    // Again, while it's already open, which does nothing.
    await callMethod(host, 'showPicker');

    await expect(page.getByRole('listbox')).toBeVisible();
  },
);

test(
  'throws from `showPicker()` while disabled or readonly, as a native input does',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-combobox disabled label="Label">
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    const errorName = () =>
      host.evaluate<string | undefined, void, Combobox>((element) => {
        try {
          element.showPicker();
        } catch (error) {
          return error instanceof DOMException ? error.name : undefined;
        }

        return;
      });

    expect(await errorName()).toBe('InvalidStateError');
    await expect(page.getByRole('listbox')).toBeHidden();

    await setProperty(host, 'disabled', false);
    await setProperty(host, 'readonly', true);

    expect(await errorName()).toBe('InvalidStateError');
    await expect(page.getByRole('listbox')).toBeHidden();
  },
);

test(
  'throws from `showPicker()` without a user gesture, as a native input does',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Label">
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    // Playwright's `evaluate()` counts as a user gesture in some browsers, so
    // the page is told there's been none.
    const errorName = await page
      .locator('slab-combobox')
      .evaluate<string | undefined, void, Combobox>((element) => {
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
    await expect(page.getByRole('listbox')).toBeHidden();
  },
);

test(
  'dispatches "loadmore" while open as the end of its Options nears the view',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-combobox::part(listbox) {
              block-size: 5rem;
            }

            slab-option {
              block-size: 2rem;
              display: block;
            }
          </style>

          <slab-combobox label="Label">
            ${Array.from(
              { length: 20 },
              (_, index) => html`<slab-option>${index}</slab-option>`,
            )}
          </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');
    const listbox = page.getByRole('listbox');

    await expect(host).not.toDispatchEvents(
      () => setProperty(host, 'open', true),
      [{ type: 'loadmore' }],
    );

    await expect(host).toDispatchEvents(
      () =>
        listbox.evaluate((element) => {
          element.scrollTop = element.scrollHeight;
        }),
      [{ bubbles: true, composed: true, type: 'loadmore' }],
    );
  },
);

test(
  'dispatches "loadmore" again when it closes and opens right away',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Label">
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    await host.evaluate((element: Combobox) => {
      let count = 0;

      element.addEventListener('loadmore', () => {
        count++;
        element.dataset.count = String(count);
      });

      element.open = true;
    });

    await expect(host).toHaveAttribute('data-count', '1');

    // All before the browser's next frame, so it never sees the end leave the
    // view.
    await host.evaluate(async (element: Combobox) => {
      element.open = false;
      await element.updateComplete;
      element.open = true;
    });

    await expect(host).toHaveAttribute('data-count', '2');
  },
);

test(
  'asks for more until nothing more is loaded',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-combobox label="Label">
          <slab-option>One</slab-option>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    // Loads one each of the first two times, neither of which fills the view,
    // and then nothing.
    await host.evaluate((element: Combobox) => {
      let count = 0;

      element.addEventListener('loadmore', async () => {
        count++;
        element.dataset.count = String(count);
        element.busy = true;

        await new Promise((resolve) => setTimeout(resolve, 10));

        if (count <= 2) {
          const option = document.createElement('slab-option');
          option.textContent = String(count);
          element.append(option);
        }

        element.busy = false;
      });
    });

    await setProperty(host, 'open', true);
    await expect(host).toHaveAttribute('data-count', '3');

    await expect(host).not.toDispatchEvents(
      () => setProperty(host, 'multiple', true),
      [{ type: 'loadmore' }],
    );
  },
);

test(
  'asks for more only while it is open and not busy',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-combobox label="Label" busy>
          <slab-option>One</slab-option>
          <span slot="loading">Loading</span>
        </slab-combobox>`,
    );

    const host = page.locator('slab-combobox');

    await expect(host).not.toDispatchEvents(
      () => setProperty(host, 'busy', false),
      [{ type: 'loadmore' }],
    );

    await setProperty(host, 'busy', true);

    await expect(host).not.toDispatchEvents(
      () => setProperty(host, 'open', true),
      [{ type: 'loadmore' }],
    );

    await expect(page.getByText('Loading')).toBeVisible();

    await expect(page.getByRole('listbox')).toHaveAttribute(
      'aria-busy',
      'true',
    );

    expect(
      await host.evaluate((element) => element.matches(':state(busy)')),
    ).toBe(true);

    await expect(host).toDispatchEvents(
      () => setProperty(host, 'busy', false),
      [{ type: 'loadmore' }],
    );

    await expect(page.getByText('Loading')).toBeHidden();

    await expect(page.getByRole('listbox')).toHaveAttribute(
      'aria-busy',
      'false',
    );

    expect(
      await host.evaluate((element) => element.matches(':state(busy)')),
    ).toBe(false);
  },
);

test(
  'closes when it is moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-combobox label="Label" open
          ><slab-option value="one">One</slab-option></slab-combobox
        >`,
    );

    const host = page.locator('slab-combobox');

    await expect(host).toHaveJSProperty('open', true);

    await host.evaluate((element) => {
      const section = document.createElement('section');
      document.body.append(section);
      section.append(element);
    });

    await expect(host).toHaveJSProperty('open', false);
  },
);
