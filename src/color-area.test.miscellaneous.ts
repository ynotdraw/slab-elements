import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-color-area label="Label"></slab-color-area>`);

  await expect(page.locator('slab-color-area')).toBeInTheCustomElementRegistry(
    'slab-color-area',
  );
});

test(
  'can be focused programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(() => html`<slab-color-area label="Label"></slab-color-area>`);

    await callMethod(page.locator('slab-color-area'), 'focus');

    await expect(
      page.getByRole('slider', { name: 'Label', exact: true }),
    ).toBeFocused();
  },
);

test(
  'takes its value from the attribute and keeps the attribute as it was',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-area label="Label" value="#F00"></slab-color-area>`,
    );

    const host = page.locator('slab-color-area');

    await expect(host).toHaveJSProperty('value', '#ff0000');

    await page
      .getByRole('slider', { name: 'Label', exact: true })
      .press('Home');

    // Like a native input: the attribute is the default value, the property is
    // the current one.
    await expect(host).toHaveJSProperty('value', '#ffffff');
    await expect(host).toHaveAttribute('value', '#F00');
  },
);

test(
  'keeps alpha in its value, and takes one that is not a color as "#000000"',
  { tag: '@miscellaneous' },
  async ({ render, page, removeAttribute, setProperty }) => {
    await render(
      () =>
        html`<slab-color-area
          label="Label"
          value="#ff000080"
        ></slab-color-area>`,
    );

    const host = page.locator('slab-color-area');

    await expect(host).toHaveJSProperty('value', '#ff000080');

    await setProperty(host, 'value', 'red');
    await expect(host).toHaveJSProperty('value', '#000000');

    await setProperty(host, 'value', '#0000ff');
    await removeAttribute(host, 'value');
    await expect(host).toHaveJSProperty('value', '#000000');
  },
);

test(
  'keeps its hue for a gray, and changes with `hue`',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-color-area label="Label" value="#00ff00"></slab-color-area>`,
    );

    const host = page.locator('slab-color-area');

    const hue = () =>
      host.evaluate((element) =>
        element.shadowRoot
          ?.querySelector<HTMLElement>('[part~="area"]')
          ?.style.getPropertyValue('--color-area-hue'),
      );

    await setProperty(host, 'value', '#808080');
    expect(await hue()).toBe('120');
    await expect(host).toHaveJSProperty('hue', 120);

    await setProperty(host, 'hue', 240);
    expect(await hue()).toBe('240');
    await expect(host).toHaveJSProperty('value', '#808080');

    // Black keeps its saturation too.
    await setProperty(host, 'value', '#ff8080');
    await setProperty(host, 'value', '#000000');

    await expect(
      page.getByRole('slider', { name: 'Label', exact: true }),
    ).toHaveValue('50');

    await setProperty(host, 'value', '#ff0000');
    await setProperty(host, 'hue', 120);
    await expect(host).toHaveJSProperty('value', '#00ff00');
  },
);

test(
  'places its thumb in the area',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-area
          label="Label"
          value="#33996680"
        ></slab-color-area>`,
    );

    const styles = await page.locator('slab-color-area').evaluate((element) => {
      const area =
        element.shadowRoot?.querySelector<HTMLElement>('[part~="area"]');

      const thumb =
        element.shadowRoot?.querySelector<HTMLElement>('[part~="thumb"]');

      return {
        block: thumb?.style.insetBlockStart,
        hue: area?.style.getPropertyValue('--color-area-hue'),
        inline: Number.parseFloat(thumb?.style.insetInlineStart ?? ''),
        opaque: area?.style.getPropertyValue('--color-area-opaque'),
        value: area?.style.getPropertyValue('--color-area-value'),
      };
    });

    expect(styles.block).toBe('40%');
    expect(styles.inline).toBeCloseTo(66.67, 1);
    expect(styles.hue).toBe('150');
    expect(styles.opaque).toBe('#339966');
    expect(styles.value).toBe('#33996680');
  },
);

test(
  'hides its label visually when `hide-label` is set',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-color-area label="Label" hide-label></slab-color-area>`,
    );

    const width = await page
      .locator('slab-color-area')
      .evaluate(
        (element) =>
          element.shadowRoot?.querySelector('[part~="label"]')?.clientWidth,
      );

    expect(width).toBeLessThanOrEqual(1);

    await expect(
      page.getByRole('slider', { name: 'Label', exact: true }),
    ).toBeAttached();
  },
);

test(
  'sets a custom state for each of its states',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(() => html`<slab-color-area label="Label"></slab-color-area>`);

    const host = page.locator('slab-color-area');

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
      const path = '/src/color-area.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-color-area',
        class extends Component {},
      );

      document.body.innerHTML = `<acme-color-area label='Label'></acme-color-area>`;
    });

    await expect(
      page.locator('acme-color-area'),
    ).toBeInTheCustomElementRegistry('acme-color-area');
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
      document.body.innerHTML = `<slab-color-area label='Label' value='#ff0000'></slab-color-area>`;

      const path = '/src/color-area.ts';
      await import(path);
    });

    await expect(page.locator('slab-color-area')).toHaveJSProperty(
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
      render(() => html`<slab-color-area></slab-color-area>`),
    ).rejects.toThrow();
  },
);

// Safari on iOS can scroll the page while a thumb is dragged, despite
// `touch-action: none`, unless "touchstart" is canceled. A plain event stands
// in for a touch, since not every browser here has `TouchEvent`.
test(
  'cancels "touchstart" on the area so dragging does not scroll the page',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(() => html`<slab-color-area label="Label"></slab-color-area>`);

    const dispatchTouchStart = () => {
      return page.locator('[data-test="area"]').evaluate((element) => {
        const event = new Event('touchstart', {
          bubbles: true,
          cancelable: true,
        });

        element.dispatchEvent(event);

        return event.defaultPrevented;
      });
    };

    expect(await dispatchTouchStart()).toBe(true);

    // Disabled, there's no drag to protect, so a touch scrolls as usual.
    await setProperty(page.locator('slab-color-area'), 'disabled', true);

    expect(await dispatchTouchStart()).toBe(false);
  },
);

test(
  'changes when a screenreader adjusts its thumb',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-area label="Label" value="#ff0000"></slab-color-area>`,
    );

    const host = page.locator('slab-color-area');

    // What a screenreader on a phone does after a swipe up: it sets the range
    // input's value and dispatches "input" and "change" from it.
    const adjust = (name: string, value: string) =>
      page
        .getByRole('slider', { name, exact: true })
        .evaluate((input: HTMLInputElement, value) => {
          input.value = value;

          input.dispatchEvent(
            new Event('input', { bubbles: true, composed: true }),
          );

          input.dispatchEvent(new Event('change', { bubbles: true }));
        }, value);

    await expect(host).toDispatchEvents(
      () => adjust('Label', '50'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('value', '#ff8080');

    await adjust('Label Brightness', '50');
    await expect(host).toHaveJSProperty('value', '#804040');

    // To what it already is, nothing changes.
    await expect(host).not.toDispatchEvents(
      () => adjust('Label Brightness', '50'),
      [{ type: 'change' }],
    );
  },
);

test(
  'keeps the colors being picked from in forced colors',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.emulateMedia({ forcedColors: 'active' });

    await render(() => html`<slab-color-area label="Label"></slab-color-area>`);

    // WebKit leaves `forced-color-adjust` out of computed styles.
    const adjust = await page
      .locator('[data-test="area"]')
      .evaluate((element) =>
        getComputedStyle(element).getPropertyValue('forced-color-adjust'),
      );

    expect(['', 'none']).toContain(adjust);
  },
);

test(
  'takes a `value` of `null` or `undefined` as empty',
  { tag: '@miscellaneous' },
  async ({ setProperty, render, page }) => {
    await render(
      () =>
        html`<slab-color-area label="Label" value="#ff0000"></slab-color-area>`,
    );

    const host = page.locator('slab-color-area');

    await setProperty(host, 'value', null);
    await expect(host).toHaveJSProperty('value', '#000000');
    await setProperty(host, 'value', undefined);
    await expect(host).toHaveJSProperty('value', '#000000');
  },
);
