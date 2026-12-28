import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type Listbox from './listbox.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-listbox label="Label">
        <slab-option>One</slab-option>
      </slab-listbox>`,
  );

  const host = page.locator('slab-listbox');

  await expect(host).toBeInTheCustomElementRegistry('slab-listbox');
});

test(
  'can be focused programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option>One</slab-option>
        </slab-listbox>`,
    );

    await callMethod(page.locator('slab-listbox'), 'focus');

    await expect(page.getByRole('listbox')).toBeFocused();
  },
);

test(
  'selects its option when its value is set initially',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label" value="two">
          <slab-option value="one">One</slab-option>
          <slab-option value="two">Two</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const options = page.locator('slab-option');

    await expect(host).toHaveJSProperty('value', 'two');
    await expect(options.nth(0)).toHaveJSProperty('selected', false);
    await expect(options.nth(1)).toHaveJSProperty('selected', true);
  },
);

test(
  'selects its option when its value is set programmatically',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option value="one" selected>One</slab-option>
          <slab-option value="two">Two</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const options = page.locator('slab-option');

    // Programmatic changes dispatch nothing, the way they don't natively.
    await expect(host).not.toDispatchEvents(
      () => setProperty(host, 'value', 'two'),
      [{ type: 'input' }, { type: 'change' }],
    );

    await expect(host).toHaveJSProperty('value', 'two');
    await expect(options.nth(0)).toHaveJSProperty('selected', false);
    await expect(options.nth(1)).toHaveJSProperty('selected', true);

    await setProperty(host, 'value', '');

    await expect(host).toHaveJSProperty('value', '');
    await expect(options.nth(1)).toHaveJSProperty('selected', false);
  },
);

test(
  'selects only the first matching option when its values are set and not multiple',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option value="one">One</slab-option>
          <slab-option value="two">Two</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    await setProperty(host, 'values', ['one', 'two']);

    await expect(host).toHaveJSProperty('values', ['one']);
  },
);

test(
  'selects every matching option when its values are set and multiple',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label" multiple>
          <slab-option value="one">One</slab-option>
          <slab-option value="two">Two</slab-option>
          <slab-option value="three">Three</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    // In the order they appear rather than the order given, the way
    // `<select multiple>` submits them.
    await setProperty(host, 'values', ['three', 'one']);

    await expect(host).toHaveJSProperty('values', ['one', 'three']);
    await expect(host).toHaveJSProperty('value', 'one');

    // Setting `value` selects that one only, as on `<select multiple>`.
    await setProperty(host, 'value', 'two');

    await expect(host).toHaveJSProperty('values', ['two']);
  },
);

test(
  'has its options and its selected options',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label" multiple>
          <slab-option selected>One</slab-option>
          <slab-option>Two</slab-option>
          <slab-option selected disabled>Three</slab-option>
        </slab-listbox>`,
    );

    const texts = await page
      .locator('slab-listbox')
      .evaluate<[string[], string[]], void, Listbox>((element) => {
        return [
          element.options.map(({ text }) => text),
          element.selectedOptions.map(({ text }) => text),
        ];
      });

    expect(texts).toStrictEqual([['One', 'Two', 'Three'], ['One']]);
  },
);

test(
  'selects an option added after its value was set',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option value="one">One</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    await setProperty(host, 'value', 'two');

    await host.evaluate<void, void, Listbox>((element) => {
      const option = document.createElement('slab-option');

      option.value = 'two';
      option.textContent = 'Two';

      element.append(option);
    });

    await expect(host).toHaveJSProperty('value', 'two');
  },
);

test(
  'does not select an option added after the user has selected one',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option value="one">One</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    await setProperty(host, 'value', 'two');
    await page.locator('slab-option').click();

    await host.evaluate<void, void, Listbox>((element) => {
      const option = document.createElement('slab-option');

      option.value = 'two';
      option.textContent = 'Two';

      element.append(option);
    });

    await expect(host).toHaveJSProperty('value', 'one');
  },
);

test(
  'gives precedence to a selected option over its initial value',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label" value="one">
          <slab-option value="one">One</slab-option>
          <slab-option value="two" selected>Two</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    await expect(host).toHaveJSProperty('value', 'two');
  },
);

test(
  'keeps the last selected option when more than one is selected initially and not multiple',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option value="one" selected>One</slab-option>
          <slab-option value="two" selected>Two</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const options = page.locator('slab-option');

    await expect(host).toHaveJSProperty('value', 'two');
    await expect(options.nth(0)).toHaveJSProperty('selected', false);
  },
);

test(
  'deselects its other options when one is selected programmatically and not multiple',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option value="one" selected>One</slab-option>
          <slab-option value="two">Two</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const options = page.locator('slab-option');

    await setProperty(options.nth(1), 'selected', true);

    await expect(host).toHaveJSProperty('value', 'two');
    await expect(options.nth(0)).toHaveJSProperty('selected', false);
  },
);

test(
  'keeps its last selected option when made not multiple',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label" multiple>
          <slab-option value="one" selected>One</slab-option>
          <slab-option value="two" selected>Two</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    await setProperty(host, 'multiple', false);

    await expect(host).toHaveJSProperty('values', ['two']);
  },
);

test(
  'updates its value when the value of its selected option is changed programmatically',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<form>
          <slab-listbox label="Label" name="name">
            <slab-option value="one" selected>One</slab-option>
          </slab-listbox>
        </form>`,
    );

    const host = page.locator('slab-listbox');

    await setProperty(page.locator('slab-option'), 'value', 'two');

    await expect(host).toHaveJSProperty('value', 'two');
    await expect(page.locator('form')).toHaveFormData('name', ['two']);
  },
);

test(
  'updates its value when its selected option is enabled programmatically',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option value="one" selected disabled>One</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    await expect(host).toHaveJSProperty('value', '');

    await setProperty(page.locator('slab-option'), 'disabled', false);

    await expect(host).toHaveJSProperty('value', 'one');
  },
);

test(
  'makes no option active when its active option is disabled',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option>One</slab-option>
          <slab-option>Two</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const options = page.locator('slab-option');

    await page.keyboard.press('Tab');

    // Another Option being disabled leaves the active one alone.
    await setProperty(options.nth(1), 'disabled', true);
    await expect(host).toHaveJSProperty('activeOption.text', 'One');

    await setProperty(options.nth(0), 'disabled', true);
    await expect(host).toHaveJSProperty('activeOption', null);
  },
);

test(
  'makes no option active when its active option is removed',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option>One</slab-option>
          <slab-option>Two</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    await page.keyboard.press('Tab');

    // Another Option being removed leaves the active one alone.
    await page
      .locator('slab-option')
      .nth(1)
      .evaluate((element) => {
        element.remove();
      });

    await expect(host).toHaveJSProperty('activeOption.text', 'One');

    await page.locator('slab-option').evaluate((element) => {
      element.remove();
    });

    await expect(host).toHaveJSProperty('activeOption', null);
  },
);

test(
  'can have its active option set programmatically',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
            <slab-option>One</slab-option>
            <slab-option>Two</slab-option>
          </slab-listbox>

          <slab-option>Elsewhere</slab-option>`,
    );

    const host = page.locator('slab-listbox');
    const options = page.locator('slab-option');

    const setActiveOption = (index: number | null) => {
      return host.evaluate<void, number | null, Listbox>((element, index) => {
        element.activeOption =
          index === null
            ? null
            : document.querySelectorAll('slab-option').item(index);
      }, index);
    };

    const isActive = () => {
      return options.nth(1).evaluate((element) => {
        return element.matches(':state(active)');
      });
    };

    await setActiveOption(1);

    await expect(host).toHaveJSProperty('activeOption.text', 'Two');
    expect(await isActive()).toBe(true);

    // One that isn't the Listbox's can't be active.
    await setActiveOption(2);

    await expect(host).toHaveJSProperty('activeOption', null);
    expect(await isActive()).toBe(false);

    await setActiveOption(0);
    await setActiveOption(null);

    await expect(host).toHaveJSProperty('activeOption', null);
  },
);

test(
  'sets `:state(disabled)` and disables its options when disabled',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option>One</slab-option>
          <slab-option disabled>Two</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const options = page.locator('slab-option');

    const states = () => {
      return host.evaluate<boolean[], void, Listbox>((element) => {
        return [element, ...element.options].map((element) => {
          return element.matches(':state(disabled)');
        });
      });
    };

    await setProperty(host, 'disabled', true);

    expect(await states()).toStrictEqual([true, true, true]);
    await expect(page.getByRole('listbox')).not.toHaveAttribute('tabindex');

    // Each Option keeps its own `disabled`.
    await expect(options.nth(0)).toHaveJSProperty('disabled', false);

    await setProperty(host, 'disabled', false);

    expect(await states()).toStrictEqual([false, false, true]);
    await expect(page.getByRole('listbox')).toHaveAttribute('tabindex', '0');
  },
);

test(
  'disables an option added while it is disabled',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label" disabled>
          <slab-option>One</slab-option>
        </slab-listbox>`,
    );

    await page.locator('slab-listbox').evaluate((element) => {
      const option = document.createElement('slab-option');

      option.textContent = 'Two';
      element.append(option);
    });

    await expect(page.getByRole('option', { name: 'Two' })).toBeDisabled();
  },
);

test(
  'sets `:state(required)`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label" required>
          <slab-option>One</slab-option>
        </slab-listbox>`,
    );

    const isRequired = await page
      .locator('slab-listbox')
      .evaluate((element) => element.matches(':state(required)'));

    expect(isRequired).toBe(true);
  },
);

// An upgrade isn't a change to the Listbox's child list, so there's no
// "slotchange". The Option announces itself instead.
test(
  'counts an option that is defined after it has rendered',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    await page.evaluate(async () => {
      // In variables rather than written inline: TypeScript resolves a
      // literal specifier as a module, and these are paths the dev server
      // serves rather than ones TypeScript can resolve.
      const path = '/src/listbox.ts';
      const optionPath = '/src/option.ts';

      await import(path);

      document.body.innerHTML = `<slab-listbox label='Label'><slab-option>One</slab-option><acme-late-option value='two' selected>Two</acme-late-option></slab-listbox>`;

      await document.querySelector('slab-listbox')?.updateComplete;

      const { default: Option } = (await import(optionPath)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define('acme-late-option', class extends Option {});
    });

    await expect(page.locator('slab-listbox')).toHaveJSProperty('value', 'two');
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
      const path = '/src/listbox.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define('acme-listbox', class extends Component {});

      document.body.innerHTML = `<acme-listbox label='Label'><slab-option value='one'>One</slab-option></acme-listbox>`;
    });

    await expect(page.locator('acme-listbox')).toBeInTheCustomElementRegistry(
      'acme-listbox',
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
          html`<slab-listbox>
            <slab-option>One</slab-option>
          </slab-listbox>`,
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
          html`<slab-listbox label="Label">
            <option>One</option>
            <slab-option>Two</slab-option>
          </slab-listbox>`,
      ),
    ).rejects.toThrow();
  },
);

test(
  'ignores options that are not its children',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option value="one">
            One
            <slab-option value="nested">Nested</slab-option>
          </slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const nested = page.locator('slab-option').nth(1);

    // Selecting, renaming, and disabling one that belongs to another Option
    // says nothing to the Listbox.
    await setProperty(nested, 'selected', true);
    await setProperty(nested, 'value', 'other');
    await setProperty(nested, 'disabled', true);

    await expect(host).toHaveJSProperty('value', '');
    await expect(host).toHaveJSProperty('options.length', 1);
  },
);

test(
  'renders only the options in view when virtual',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-listbox::part(listbox) {
              block-size: 200px;
            }

            slab-option {
              block-size: 20px;
            }
          </style>

          <slab-listbox label="Label" virtual>
            ${Array.from({ length: 1000 }, (_, index) => {
              return html`<slab-option>Option ${index}</slab-option>`;
            })}
          </slab-listbox>`,
    );

    const listbox = page.getByRole('listbox');

    await expect(page.getByRole('option', { name: 'Option 0' })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Option 999' })).toBeHidden();

    // Ten in view plus a few either side, rather than all thousand.
    expect(await page.getByRole('option').count()).toBeLessThan(30);

    // As tall as it would be with every option rendered, so the scrollbar is
    // too.
    expect(await listbox.evaluate(({ scrollHeight }) => scrollHeight)).toBe(
      20_000,
    );
  },
);

test(
  'renders the options scrolled to when virtual',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-listbox::part(listbox) {
              block-size: 200px;
            }

            slab-option {
              block-size: 20px;
            }
          </style>

          <slab-listbox label="Label" virtual>
            ${Array.from({ length: 1000 }, (_, index) => {
              return html`<slab-option>Option ${index}</slab-option>`;
            })}
          </slab-listbox>`,
    );

    await page.getByRole('listbox').evaluate((element) => {
      element.scrollTop = 10_000;
    });

    await expect(
      page.getByRole('option', { name: 'Option 500' }),
    ).toBeInViewport();

    await expect(page.getByRole('option', { name: 'Option 0' })).toBeHidden();
  },
);

test(
  'renders only the options and groups in view when virtual',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-listbox::part(listbox) {
              block-size: 200px;
            }

            slab-option {
              block-size: 20px;
            }
          </style>

          <slab-listbox label="Label" virtual>
            ${['One', 'Two', 'Three'].map((label) => {
              return html`<slab-option-group label=${label}>
                ${Array.from({ length: 300 }, (_, index) => {
                  return html`<slab-option>${label} ${index}</slab-option>`;
                })}
              </slab-option-group>`;
            })}
          </slab-listbox>`,
    );

    const listbox = page.getByRole('listbox');

    await expect(page.getByRole('group', { name: 'One' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Three' })).toBeHidden();

    await listbox.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });

    await expect(
      page.getByRole('option', { name: 'Three 299' }),
    ).toBeInViewport();

    await expect(page.getByRole('group', { name: 'One' })).toBeHidden();

    // Where one group ends and the next begins, both are rendered, with the
    // next's label right after the last option of the first.
    await listbox.evaluate((element) => {
      element.scrollTop = 5950;
    });

    await expect(
      page.getByRole('option', { name: 'One 299' }),
    ).toBeInViewport();

    await expect(page.getByRole('option', { name: 'Two 0' })).toBeInViewport();

    const [end, start] = await page.evaluate(() => {
      const option = document.querySelectorAll('slab-option')[299];
      const group = document.querySelectorAll('slab-option-group')[1];

      return [
        option?.getBoundingClientRect().bottom,
        group?.getBoundingClientRect().top,
      ];
    });

    expect(start).toBe(end);

    // Its label is where it would be with every option rendered: above its
    // first option rather than above the first one rendered.
    await listbox.evaluate((element) => {
      element.scrollTop = 0;
    });

    await page.getByRole('option', { name: 'One 0' }).waitFor();

    const [label, option] = await page.evaluate(() => {
      const group = document.querySelector('slab-option-group');
      const first = document.querySelector('slab-option');

      return [
        group?.getBoundingClientRect().top,
        first?.getBoundingClientRect().top,
      ];
    });

    expect(option).toBeGreaterThan(Number(label));
  },
);

test(
  'renders every option when virtual is removed',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-listbox::part(listbox) {
              block-size: 200px;
            }

            slab-option {
              block-size: 20px;
            }
          </style>

          <slab-listbox label="Label" virtual>
            <slab-option-group label="Group">
              ${Array.from({ length: 100 }, (_, index) => {
                return html`<slab-option>Option ${index}</slab-option>`;
              })}
            </slab-option-group>
          </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    await expect(page.getByRole('option', { name: 'Option 99' })).toBeHidden();

    await setProperty(host, 'virtual', false);

    await expect(page.getByRole('option', { name: 'Option 99' })).toBeVisible();

    await expect(page.getByRole('option').first()).not.toHaveAttribute(
      'aria-setsize',
    );

    await expect(page.getByRole('option')).toHaveCount(100);
  },
);

test(
  'renders the options in view when virtual and reconnected',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-listbox::part(listbox) {
              block-size: 200px;
            }

            slab-option {
              block-size: 20px;
            }
          </style>

          <slab-listbox label="Label" virtual>
            ${Array.from({ length: 100 }, (_, index) => {
              return html`<slab-option>Option ${index}</slab-option>`;
            })}
          </slab-listbox>`,
    );

    await page.locator('slab-listbox').evaluate((element) => {
      const parent = element.parentElement;
      element.remove();
      parent?.append(element);
    });

    await page.getByRole('listbox').evaluate((element) => {
      element.scrollTop = 1000;
    });

    await expect(
      page.getByRole('option', { name: 'Option 50' }),
    ).toBeInViewport();

    await expect(page.getByRole('option', { name: 'Option 0' })).toBeHidden();
  },
);

test(
  'renders the options in view when options are removed and virtual',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-listbox::part(listbox) {
              block-size: 200px;
            }

            slab-option {
              block-size: 20px;
            }
          </style>

          <slab-listbox label="Label" virtual>
            ${Array.from({ length: 100 }, (_, index) => {
              return html`<slab-option>Option ${index}</slab-option>`;
            })}
          </slab-listbox>`,
    );

    const listbox = page.getByRole('listbox');

    await page.locator('slab-option').evaluateAll((options) => {
      for (const option of options.slice(0, 98)) {
        option.remove();
      }
    });

    await expect(page.getByRole('option', { name: 'Option 99' })).toBeVisible();
    await expect(page.getByRole('option')).toHaveCount(2);

    await expect(
      page.getByRole('option', { name: 'Option 99' }),
    ).toHaveAttribute('aria-setsize', '2');

    expect(await listbox.evaluate(({ scrollHeight }) => scrollHeight)).toBe(
      200,
    );
  },
);

test(
  'renders its option when it has one and is virtual',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-listbox::part(listbox) {
              block-size: 200px;
            }
          </style>

          <slab-listbox label="Label" virtual>
            <slab-option>One</slab-option>
          </slab-listbox>`,
    );

    await expect(page.getByRole('option', { name: 'One' })).toBeVisible();
  },
);

test(
  'renders nothing when its options are removed and it is virtual',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-listbox::part(listbox) {
              block-size: 200px;
            }
          </style>

          <slab-listbox label="Label" virtual>
            <slab-option>One</slab-option>
          </slab-listbox>`,
    );

    await page.locator('slab-option').evaluate((element) => {
      element.remove();
    });

    await expect(page.locator('slab-listbox')).toHaveJSProperty(
      'options.length',
      0,
    );

    expect(
      await page.getByRole('listbox').evaluate(({ scrollHeight }) => {
        return scrollHeight;
      }),
    ).toBe(200);
  },
);

test(
  'dispatches "loadmore" as the end of its Options nears the view',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-listbox::part(listbox) {
              block-size: 5rem;
              overflow: auto;
            }

            slab-option {
              block-size: 2rem;
              display: block;
            }
          </style>

          <slab-listbox label="Label">
            ${Array.from(
              { length: 20 },
              (_, index) => html`<slab-option>${index}</slab-option>`,
            )}
          </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const listbox = page.getByRole('listbox');

    await expect(host).not.toDispatchEvents(
      () => listbox.evaluate((element) => element.scrollBy(0, 64)),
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
  'asks for more again once it is no longer busy and the end is still in view',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label" busy>
          <slab-option>One</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    await expect(host).not.toDispatchEvents(
      () => setProperty(host, 'multiple', true),
      [{ type: 'loadmore' }],
    );

    await expect(host).toDispatchEvents(
      () => setProperty(host, 'busy', false),
      [{ type: 'loadmore' }],
    );

    // Nothing more was loaded, so it isn't asked for again.
    await expect(host).not.toDispatchEvents(
      () => setProperty(host, 'multiple', false),
      [{ type: 'loadmore' }],
    );
  },
);

test(
  'asks for more until nothing more is loaded',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label" busy>
          <slab-option>One</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    // Loads one each of the first two times, neither of which fills the view,
    // and then nothing.
    await host.evaluate((element: Listbox) => {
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

    await setProperty(host, 'busy', false);
    await expect(host).toHaveAttribute('data-count', '3');

    await expect(host).not.toDispatchEvents(
      () => setProperty(host, 'multiple', true),
      [{ type: 'loadmore' }],
    );

    // Loaded for another reason, such as a search.
    await setProperty(host, 'busy', true);

    await expect(host).toDispatchEvents(
      () => setProperty(host, 'busy', false),
      [{ type: 'loadmore' }],
    );
  },
);

test(
  'asks for more after a search that finds as many Options while more loads',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label" busy>
          <slab-option>One</slab-option>
          <slab-option>Two</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    // The first load never finishes, as when a search cancels it.
    await host.evaluate((element: Listbox) => {
      let count = 0;

      element.addEventListener('loadmore', () => {
        count++;
        element.dataset.count = String(count);
        element.busy = true;
      });

      element.busy = false;
    });

    await expect(host).toHaveAttribute('data-count', '1');

    // The same elements with other text, as a framework may leave them.
    await host.evaluate((element: Listbox) => {
      for (const option of element.options) {
        option.textContent = `Found ${option.text}`;
      }

      element.busy = false;
    });

    await expect(host).toHaveAttribute('data-count', '2');
  },
);

test(
  'asks for more once when what loads fills the view',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-listbox::part(listbox) {
              block-size: 5rem;
              overflow: auto;
            }

            slab-option {
              block-size: 2rem;
              display: block;
            }
          </style>

          <slab-listbox label="Label">
            ${Array.from(
              { length: 20 },
              (_, index) => html`<slab-option>${index}</slab-option>`,
            )}
          </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const listbox = page.locator('[data-test="listbox"]');

    // Loads without waiting for a frame, as from a cache.
    await host.evaluate((element: Listbox) => {
      let count = 0;

      element.addEventListener('loadmore', async () => {
        count++;
        element.dataset.count = String(count);
        element.busy = true;
        await element.updateComplete;

        // Only the first few, so it fails rather than hangs.
        for (let index = 0; index < 20 && count < 5; index++) {
          const option = document.createElement('slab-option');
          option.textContent = `${count}-${index}`;
          element.append(option);
        }

        element.busy = false;
      });
    });

    await listbox.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });

    await expect(host).toHaveAttribute('data-count', '1');

    // Long enough for it to have asked again.
    await host.evaluate(async () => {
      for (let frame = 0; frame < 10; frame++) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    });

    await expect(host).toHaveAttribute('data-count', '1');

    await listbox.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });

    await expect(host).toHaveAttribute('data-count', '2');
  },
);

test(
  'asks for more each time its end is scrolled to while it is never busy',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-listbox::part(listbox) {
              block-size: 5rem;
              overflow: auto;
            }

            slab-option {
              block-size: 2rem;
              display: block;
            }
          </style>

          <slab-listbox label="Label">
            ${Array.from(
              { length: 20 },
              (_, index) => html`<slab-option>${index}</slab-option>`,
            )}
          </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const listbox = page.getByRole('listbox');

    for (let count = 0; count < 2; count++) {
      await expect(host).toDispatchEvents(
        () =>
          listbox.evaluate((element) => {
            element.scrollTop = element.scrollHeight;
          }),
        [{ type: 'loadmore' }],
      );

      await expect(host).not.toDispatchEvents(
        () =>
          listbox.evaluate((element) => {
            element.scrollTop = 0;
          }),
        [{ type: 'loadmore' }],
      );
    }
  },
);

test(
  'asks for more once when nothing more is loaded and its loading slot is tall',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-listbox::part(listbox) {
              block-size: 5rem;
              overflow: auto;
            }

            slab-option {
              block-size: 2rem;
              display: block;
            }
          </style>

          <slab-listbox label="Label">
            ${Array.from(
              { length: 20 },
              (_, index) => html`<slab-option>${index}</slab-option>`,
            )}
            <div slot="loading" style="block-size: 20rem">Loading</div>
          </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const listbox = page.getByRole('listbox');

    await host.evaluate((element: Listbox) => {
      let count = 0;

      element.addEventListener('loadmore', async () => {
        count++;
        element.dataset.count = String(count);
        element.busy = true;

        // Long enough for the browser to notice if what's in view changes.
        await new Promise((resolve) => setTimeout(resolve, 100));

        element.busy = false;
      });
    });

    await listbox.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });

    await expect(host).toHaveAttribute('data-count', '1');
    await expect(page.getByText('Loading')).toBeHidden();

    await expect(host).not.toDispatchEvents(
      () => setProperty(host, 'multiple', true),
      [{ type: 'loadmore' }],
    );

    // Scrolled away from and back to.
    await expect(host).not.toDispatchEvents(
      () =>
        listbox.evaluate((element) => {
          element.scrollTop = 0;
        }),
      [{ type: 'loadmore' }],
    );

    await expect(host).toDispatchEvents(
      () =>
        listbox.evaluate((element) => {
          element.scrollTop = element.scrollHeight;
        }),
      [{ type: 'loadmore' }],
    );
  },
);

test(
  'does not ask for more while disabled',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label" busy disabled>
          <slab-option>One</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    await expect(host).not.toDispatchEvents(
      () => setProperty(host, 'busy', false),
      [{ type: 'loadmore' }],
    );

    await expect(host).toDispatchEvents(
      () => setProperty(host, 'disabled', false),
      [{ type: 'loadmore' }],
    );
  },
);

test(
  'asks for more again when it is put back in the page',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Label">
          <slab-option>One</slab-option>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');

    await expect(host).toDispatchEvents(
      () =>
        host.evaluate((element) => {
          const parent = element.parentElement;

          element.remove();
          parent?.append(element);
        }),
      [{ type: 'loadmore' }],
    );
  },
);

test(
  'shows its loading slot and is busy while busy',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-listbox label="Label" busy>
          <slab-option>One</slab-option>
          <span slot="loading">Loading</span>
        </slab-listbox>`,
    );

    const host = page.locator('slab-listbox');
    const loading = page.getByText('Loading');

    await expect(loading).toBeVisible();

    await expect(page.getByRole('listbox')).toHaveAttribute(
      'aria-busy',
      'true',
    );

    expect(
      await host.evaluate((element) => element.matches(':state(busy)')),
    ).toBe(true);

    await setProperty(host, 'busy', false);

    await expect(loading).toBeHidden();

    await expect(page.getByRole('listbox')).toHaveAttribute(
      'aria-busy',
      'false',
    );

    expect(
      await host.evaluate((element) => element.matches(':state(busy)')),
    ).toBe(false);
  },
);
