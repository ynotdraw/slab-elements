import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type Autocomplete from './autocomplete.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-autocomplete label="Label">
        <slab-option>One</slab-option>
      </slab-autocomplete>`,
  );

  await expect(
    page.locator('slab-autocomplete'),
  ).toBeInTheCustomElementRegistry('slab-autocomplete');
});

test(
  'filters with its `filter`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label">
          <slab-option value="new-file">New file</slab-option>
          <slab-option value="settings">Settings</slab-option>
        </slab-autocomplete>`,
    );

    const host = page.locator('slab-autocomplete');
    const options = page.locator('slab-option');

    await host.evaluate<void, void, Autocomplete>((element) => {
      element.filter = (option, query) => option.value.startsWith(query);
    });

    await page.getByRole('combobox').pressSequentially('set');

    await expect(options.nth(0)).toBeHidden();
    await expect(options.nth(1)).toBeVisible();
    await expect(host).toHaveJSProperty('activeOption.textContent', 'Settings');

    // A new `filter` alone, with nothing typed, leaves every Option shown.
    await page.getByRole('combobox').fill('');

    await host.evaluate<void, void, Autocomplete>((element) => {
      element.filter = () => false;
    });

    await expect(options.nth(0)).toBeVisible();
  },
);

test(
  'makes the first match active when options arrive after a search',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label">
          <slab-option>Apple</slab-option>
        </slab-autocomplete>`,
    );

    const host = page.locator('slab-autocomplete');

    // As a server would, with what matches the query.
    await host.evaluate<void, void, Autocomplete>((element) => {
      element.filter = () => true;

      element.addEventListener('search', () => {
        element.busy = true;

        setTimeout(() => {
          element.replaceChildren(
            ...['Banana', 'Blueberry'].map((text) => {
              const option = document.createElement('slab-option');
              option.textContent = text;

              return option;
            }),
          );

          element.busy = false;
        }, 0);
      });
    });

    await page.getByRole('combobox').pressSequentially('b');

    await expect(page.locator('slab-option')).toHaveCount(2);
    await expect(host).toHaveJSProperty('activeOption.textContent', 'Banana');
  },
);

test(
  'stops its input\'s own "input" and "change"',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label">
            <slab-option>One</slab-option>
          </slab-autocomplete>

          <button>Button</button>`,
    );

    const host = page.locator('slab-autocomplete');

    await expect(host).not.toDispatchEvents(async () => {
      await page.getByRole('combobox').pressSequentially('o');
      await page.getByRole('button').focus();
    }, [{ type: 'input' }, { type: 'change' }]);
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
      const path = '/src/autocomplete.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      const styles = new CSSStyleSheet();
      styles.replaceSync("[part~='listbox'] { padding: 1rem; }");

      window.customElements.define(
        'acme-autocomplete',
        class extends Component {
          static styles = styles;
        },
      );

      document.body.innerHTML = `<acme-autocomplete label="Label">
        <slab-option>One</slab-option>
        <slab-option>Two</slab-option>
      </acme-autocomplete>`;
    });

    await expect(
      page.locator('acme-autocomplete'),
    ).toBeInTheCustomElementRegistry('acme-autocomplete');

    await page.getByRole('combobox').pressSequentially('Tw');

    // Its functional styles are kept alongside the subclass's.
    await expect(page.locator('slab-option').nth(0)).toBeHidden();
    await expect(page.locator('slab-option').nth(1)).toBeVisible();
  },
);
