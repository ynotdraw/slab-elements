import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-color-swatch-picker
        label="Label"
        swatches="#ff0000 #00ff00"
      ></slab-color-swatch-picker>`,
  );

  await expect(
    page.locator('slab-color-swatch-picker'),
  ).toBeInTheCustomElementRegistry('slab-color-swatch-picker');
});

test(
  'keeps alpha in its value, and takes one that is not a color as "#000000"',
  { tag: '@miscellaneous' },
  async ({ render, page, removeAttribute, setProperty }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000 #00ff00"
          value="#ff000080"
        ></slab-color-swatch-picker>`,
    );

    const host = page.locator('slab-color-swatch-picker');

    await expect(host).toHaveJSProperty('value', '#ff000080');

    await setProperty(host, 'value', 'red');
    await expect(host).toHaveJSProperty('value', '#000000');

    await setProperty(host, 'value', '#0000ff');
    await removeAttribute(host, 'value');
    await expect(host).toHaveJSProperty('value', '#000000');
  },
);

test(
  'hides its label visually when `hide-label` is set',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000 #00ff00"
          hide-label
        ></slab-color-swatch-picker>`,
    );

    const width = await page
      .locator('slab-color-swatch-picker')
      .evaluate(
        (element) =>
          element.shadowRoot?.querySelector('[part~="label"]')?.clientWidth,
      );

    expect(width).toBeLessThanOrEqual(1);
    await expect(page.getByRole('listbox', { name: 'Label' })).toBeAttached();
  },
);

test(
  'sets a custom state for each of its states',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000 #00ff00"
        ></slab-color-swatch-picker>`,
    );

    const host = page.locator('slab-color-swatch-picker');

    await setProperty(host, 'disabled', true);

    expect(
      await host.evaluate((element) => element.matches(':state(disabled)')),
    ).toBe(true);

    await setProperty(host, 'disabled', false);

    expect(
      await host.evaluate((element) => element.matches(':state(disabled)')),
    ).toBe(false);
  },
);

test(
  'can be focused programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000 #00ff00"
          value="#00ff00"
        ></slab-color-swatch-picker>`,
    );

    await callMethod(page.locator('slab-color-swatch-picker'), 'focus');

    await expect(page.getByRole('option', { name: '#00ff00' })).toBeFocused();
  },
);

test(
  'selects the swatch that is its value, or none',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000 #00ff00"
          value="#F00"
        ></slab-color-swatch-picker>`,
    );

    const host = page.locator('slab-color-swatch-picker');
    const red = page.getByRole('option', { name: '#ff0000' });

    await expect(red).toHaveAttribute('aria-selected', 'true');
    await expect(red).toHaveAttribute('part', 'swatch selected');
    await expect(host).toHaveAttribute('value', '#F00');

    // A color that isn't a swatch is still its value.
    await setProperty(host, 'value', '#0000ff80');
    await expect(host).toHaveJSProperty('value', '#0000ff80');
    await expect(red).toHaveAttribute('aria-selected', 'false');

    await setProperty(host, 'value', 'red');
    await expect(host).toHaveJSProperty('value', '#000000');
  },
);

test(
  'colors each swatch',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.emulateMedia({ forcedColors: 'active' });

    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000"
        ></slab-color-swatch-picker>`,
    );

    // Kept in forced colors too, which would make it the user's background
    // instead. Only Chromium emulates forced colors, so elsewhere this holds
    // either way.
    await expect(page.getByRole('option', { name: '#ff0000' })).toHaveCSS(
      'background-color',
      'rgb(255, 0, 0)',
    );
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
      const path = '/src/color-swatch-picker.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-color-swatch-picker',
        class extends Component {},
      );

      document.body.innerHTML = `<acme-color-swatch-picker label='Label' swatches='#ff0000'></acme-color-swatch-picker>`;
    });

    await expect(
      page.locator('acme-color-swatch-picker'),
    ).toBeInTheCustomElementRegistry('acme-color-swatch-picker');
  },
);

// An element already on the page is upgraded as its class is defined, before
// anything after the class in its module has run.
test(
  'upgrades an element that is already on the page',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    await page.evaluate(async () => {
      document.body.innerHTML = `<slab-color-swatch-picker label='Label' swatches='#ff0000' value='#ff0000'></slab-color-swatch-picker>`;

      const path = '/src/color-swatch-picker.ts';
      await import(path);
    });

    await expect(page.locator('slab-color-swatch-picker')).toHaveJSProperty(
      'value',
      '#ff0000',
    );
  },
);

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-color-swatch-picker></slab-color-swatch-picker>`),
    ).rejects.toThrow();
  },
);

// Safari on iOS can scroll the page while a thumb is dragged, despite
// `touch-action: none`, unless "touchstart" is canceled. A plain event stands
// in for a touch, since not every browser here has `TouchEvent`.

test(
  'takes a `value` of `null` or `undefined` as empty',
  { tag: '@miscellaneous' },
  async ({ setProperty, render, page }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000"
          value="#ff0000"
        ></slab-color-swatch-picker>`,
    );

    const host = page.locator('slab-color-swatch-picker');

    await setProperty(host, 'value', null);
    await expect(host).toHaveJSProperty('value', '#000000');
    await setProperty(host, 'value', undefined);
    await expect(host).toHaveJSProperty('value', '#000000');
  },
);

test(
  'takes a `swatches` of `null` or `undefined` as empty',
  { tag: '@miscellaneous' },
  async ({ setProperty, render, page }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000"
          value="#ff0000"
        ></slab-color-swatch-picker>`,
    );

    const host = page.locator('slab-color-swatch-picker');

    await setProperty(host, 'swatches', null);
    await expect(page.getByRole('option')).toHaveCount(0);
    await setProperty(host, 'swatches', undefined);
    await expect(page.getByRole('option')).toHaveCount(0);
  },
);
