import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () => html`<slab-color-slider label="Label"></slab-color-slider>`,
  );

  await expect(
    page.locator('slab-color-slider'),
  ).toBeInTheCustomElementRegistry('slab-color-slider');
});

test(
  'can be focused programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-color-slider label="Label"></slab-color-slider>`,
    );

    await callMethod(page.locator('slab-color-slider'), 'focus');

    await expect(page.getByRole('slider', { name: 'Label' })).toBeFocused();
  },
);

test(
  'takes its value from the attribute and keeps the attribute as it was',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-slider
          label="Label"
          value="#F00"
        ></slab-color-slider>`,
    );

    const host = page.locator('slab-color-slider');

    await expect(host).toHaveJSProperty('value', '#ff0000');

    await page.getByRole('slider', { name: 'Label' }).press('PageUp');

    // Like a native input: the attribute is the default value, the property is
    // the current one.
    await expect(host).toHaveJSProperty('value', '#ff9900');
    await expect(host).toHaveAttribute('value', '#F00');
  },
);

test(
  'keeps alpha in its value, and takes one that is not a color as "#000000"',
  { tag: '@miscellaneous' },
  async ({ render, page, removeAttribute, setProperty }) => {
    await render(
      () =>
        html`<slab-color-slider
          label="Label"
          value="#ff000080"
        ></slab-color-slider>`,
    );

    const host = page.locator('slab-color-slider');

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
        html`<slab-color-slider
          label="Label"
          value="#00ff00"
        ></slab-color-slider>`,
    );

    const host = page.locator('slab-color-slider');
    const slider = page.getByRole('slider', { name: 'Label' });

    await setProperty(host, 'value', '#808080');
    await expect(slider).toHaveValue('120');
    await expect(host).toHaveJSProperty('hue', 120);

    await setProperty(host, 'hue', 240);
    await expect(slider).toHaveValue('240');
    await expect(host).toHaveJSProperty('value', '#808080');

    await setProperty(host, 'value', '#ff0000');
    await setProperty(host, 'hue', 500);
    await expect(host).toHaveJSProperty('hue', 360);
    await expect(host).toHaveJSProperty('value', '#ff0000');
  },
);

test(
  'takes a `channel` that is not one as "hue"',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-color-slider
          label="Label"
          value="#00ff00"
        ></slab-color-slider>`,
    );

    const host = page.locator('slab-color-slider');

    await setAttribute(host, 'channel', 'nope');

    await expect(page.getByRole('slider', { name: 'Label' })).toHaveValue(
      '120',
    );
  },
);

test(
  'places its thumb along the track, and colors the track',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-color-slider
          label="Label"
          value="#33996680"
        ></slab-color-slider>`,
    );

    const host = page.locator('slab-color-slider');

    const read = () => {
      return host.evaluate((element) => {
        const track =
          element.shadowRoot?.querySelector<HTMLElement>('[part~="track"]');

        const thumb =
          element.shadowRoot?.querySelector<HTMLElement>('[part~="thumb"]');

        return {
          hue: track?.style.getPropertyValue('--color-slider-hue'),
          inline: Number.parseFloat(thumb?.style.insetInlineStart ?? ''),
          opaque: track?.style.getPropertyValue('--color-slider-opaque'),
          stops: track?.style.getPropertyValue('--color-slider-stops'),
          value: track?.style.getPropertyValue('--color-slider-value'),
        };
      });
    };

    const hue = await read();

    expect(hue.inline).toBeCloseTo(41.67, 1);
    expect(hue.hue).toBe('150');
    expect(hue.opaque).toBe('#339966');
    expect(hue.value).toBe('#33996680');
    expect(hue.stops).toBe('#f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00');

    await setAttribute(host, 'channel', 'saturation');
    const saturation = await read();
    expect(saturation.stops).toBe('#999999, #00994d');

    await setAttribute(host, 'channel', 'brightness');
    const brightness = await read();
    expect(brightness.stops).toBe('#000000, #55ffaa');

    await setAttribute(host, 'channel', 'alpha');
    const alpha = await read();
    expect(alpha.stops).toBe('#33996600, #339966');
    expect(alpha.inline).toBeCloseTo(50.2, 1);
  },
);

test(
  'hides its label visually when `hide-label` is set',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-slider label="Label" hide-label></slab-color-slider>`,
    );

    const width = await page
      .locator('slab-color-slider')
      .evaluate(
        (element) =>
          element.shadowRoot?.querySelector('[part~="label"]')?.clientWidth,
      );

    expect(width).toBeLessThanOrEqual(1);
    await expect(page.getByRole('slider', { name: 'Label' })).toBeAttached();
  },
);

test(
  'sets a custom state for each of its states',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-color-slider label="Label"></slab-color-slider>`,
    );

    const host = page.locator('slab-color-slider');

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
      const path = '/src/color-slider.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-color-slider',
        class extends Component {},
      );

      document.body.innerHTML = `<acme-color-slider label='Label'></acme-color-slider>`;
    });

    await expect(
      page.locator('acme-color-slider'),
    ).toBeInTheCustomElementRegistry('acme-color-slider');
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
      document.body.innerHTML = `<slab-color-slider label='Label' value='#ff0000'></slab-color-slider>`;

      const path = '/src/color-slider.ts';
      await import(path);
    });

    await expect(page.locator('slab-color-slider')).toHaveJSProperty(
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
      render(() => html`<slab-color-slider></slab-color-slider>`),
    ).rejects.toThrow();
  },
);

// Safari on iOS can scroll the page while a thumb is dragged, despite
// `touch-action: none`, unless "touchstart" is canceled. A plain event stands
// in for a touch, since not every browser here has `TouchEvent`.
test(
  'cancels "touchstart" on the track so dragging does not scroll the page',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-color-slider label="Label"></slab-color-slider>`,
    );

    const dispatchTouchStart = () => {
      return page.locator('[data-test="track"]').evaluate((element) => {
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
    await setProperty(page.locator('slab-color-slider'), 'disabled', true);

    expect(await dispatchTouchStart()).toBe(false);
  },
);

test(
  'changes when a screenreader adjusts its thumb',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-slider
          label="Label"
          value="#ff0000"
        ></slab-color-slider>`,
    );

    const host = page.locator('slab-color-slider');

    // What a screenreader on a phone does after a swipe up: it sets the range
    // input's value and dispatches "input" and "change" from it.
    const adjust = (value: string) =>
      page
        .getByRole('slider', { name: 'Label' })
        .evaluate((input: HTMLInputElement, value) => {
          input.value = value;

          input.dispatchEvent(
            new Event('input', { bubbles: true, composed: true }),
          );

          input.dispatchEvent(new Event('change', { bubbles: true }));
        }, value);

    await expect(host).toDispatchEvents(
      () => adjust('120'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(host).toHaveJSProperty('value', '#00ff00');

    // To what it already is, nothing changes.
    await expect(host).not.toDispatchEvents(
      () => adjust('120'),
      [{ type: 'change' }],
    );
  },
);

test(
  'keeps the colors being picked from in forced colors',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.emulateMedia({ forcedColors: 'active' });

    await render(
      () => html`<slab-color-slider label="Label"></slab-color-slider>`,
    );

    // WebKit leaves `forced-color-adjust` out of computed styles.
    const adjust = await page
      .locator('[data-test="track"]')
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
        html`<slab-color-slider
          label="Label"
          value="#ff0000"
        ></slab-color-slider>`,
    );

    const host = page.locator('slab-color-slider');

    await setProperty(host, 'value', null);
    await expect(host).toHaveJSProperty('value', '#000000');
    await setProperty(host, 'value', undefined);
    await expect(host).toHaveJSProperty('value', '#000000');
  },
);
