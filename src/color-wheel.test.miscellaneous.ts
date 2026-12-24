import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-color-wheel label="Label"></slab-color-wheel>`);

  await expect(page.locator('slab-color-wheel')).toBeInTheCustomElementRegistry(
    'slab-color-wheel',
  );
});

test(
  'can be focused programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-color-wheel label="Label"></slab-color-wheel>`,
    );

    await callMethod(page.locator('slab-color-wheel'), 'focus');

    await expect(page.getByRole('slider', { name: 'Label' })).toBeFocused();
  },
);

test(
  'takes its value from the attribute and keeps the attribute as it was',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-wheel label="Label" value="#F00"></slab-color-wheel>`,
    );

    const host = page.locator('slab-color-wheel');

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
        html`<slab-color-wheel
          label="Label"
          value="#ff000080"
        ></slab-color-wheel>`,
    );

    const host = page.locator('slab-color-wheel');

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
        html`<slab-color-wheel
          label="Label"
          value="#00ff00"
        ></slab-color-wheel>`,
    );

    const host = page.locator('slab-color-wheel');
    const slider = page.getByRole('slider', { name: 'Label' });

    await setProperty(host, 'value', '#808080');
    await expect(slider).toHaveValue('120');
    await expect(host).toHaveJSProperty('hue', 120);

    await setProperty(host, 'hue', 240);
    await expect(slider).toHaveValue('240');
    await expect(host).toHaveJSProperty('value', '#808080');

    // 360 is all the way around, back at 0.
    await setProperty(host, 'value', '#ff0000');
    await setProperty(host, 'hue', 500);
    await expect(host).toHaveJSProperty('hue', 360);
    await expect(slider).toHaveValue('0');
    await expect(host).toHaveJSProperty('value', '#ff0000');
  },
);

test(
  'places its thumb on the ring at its hue',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-color-wheel {
              --color-wheel-thickness: 20px;

              display: block;
              inline-size: 200px;
            }

            slab-color-wheel::part(thumb) {
              block-size: 10px;
              inline-size: 10px;
            }
          </style>
          <slab-color-wheel label="Label" value="#ff0000"></slab-color-wheel>`,
    );

    const host = page.locator('slab-color-wheel');

    // The thumb's center, from the wheel's center. Plus 0, since a rounded
    // -0.4 is -0, which isn't strictly 0.
    const read = async () => {
      const wheel = await page.locator('[data-test="wheel"]').boundingBox();
      const thumb = await page.locator('[part~="thumb"]').boundingBox();

      return {
        x:
          0 +
          Math.round(
            (thumb?.x ?? 0) +
              (thumb?.width ?? 0) / 2 -
              (wheel?.x ?? 0) -
              (wheel?.width ?? 0) / 2,
          ),
        y:
          0 +
          Math.round(
            (thumb?.y ?? 0) +
              (thumb?.height ?? 0) / 2 -
              (wheel?.y ?? 0) -
              (wheel?.height ?? 0) / 2,
          ),
      };
    };

    // Halfway through the ring, 90 pixels from the center.
    expect(await read()).toStrictEqual({ x: 0, y: -90 });

    await setProperty(host, 'value', '#80ff00');
    expect(await read()).toStrictEqual({ x: 90, y: 0 });

    await setProperty(host, 'value', '#00ffff');
    expect(await read()).toStrictEqual({ x: 0, y: 90 });

    await setProperty(host, 'value', '#8000ff');
    expect(await read()).toStrictEqual({ x: -90, y: 0 });

    const properties = await host.evaluate((element) => {
      const wheel =
        element.shadowRoot?.querySelector<HTMLElement>('[part~="wheel"]');

      return {
        hue: wheel?.style.getPropertyValue('--color-wheel-hue'),
        opaque: wheel?.style.getPropertyValue('--color-wheel-opaque'),
        value: wheel?.style.getPropertyValue('--color-wheel-value'),
      };
    });

    expect(properties).toStrictEqual({
      hue: '270.11764705882354',
      opaque: '#8000ff',
      value: '#8000ff',
    });
  },
);

test(
  'places its thumb the same way when right-to-left',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-color-wheel {
              --color-wheel-thickness: 20px;

              display: block;
              inline-size: 200px;
            }

            slab-color-wheel::part(thumb) {
              block-size: 10px;
              inline-size: 10px;
            }
          </style>
          <div dir="rtl">
            <slab-color-wheel label="Label" value="#80ff00"></slab-color-wheel>
          </div>`,
    );

    const wheel = await page.locator('[data-test="wheel"]').boundingBox();
    const thumb = await page.locator('[part~="thumb"]').boundingBox();

    expect(
      Math.round(
        (thumb?.x ?? 0) +
          (thumb?.width ?? 0) / 2 -
          (wheel?.x ?? 0) -
          (wheel?.width ?? 0) / 2,
      ),
    ).toBe(90);
  },
);

test(
  'hides its label visually when `hide-label` is set',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-wheel label="Label" hide-label></slab-color-wheel>`,
    );

    const width = await page
      .locator('slab-color-wheel')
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
      () => html`<slab-color-wheel label="Label"></slab-color-wheel>`,
    );

    const host = page.locator('slab-color-wheel');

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
      const path = '/src/color-wheel.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-color-wheel',
        class extends Component {},
      );

      document.body.innerHTML = `<acme-color-wheel label='Label'></acme-color-wheel>`;
    });

    await expect(
      page.locator('acme-color-wheel'),
    ).toBeInTheCustomElementRegistry('acme-color-wheel');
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
      document.body.innerHTML = `<slab-color-wheel label='Label' value='#ff0000'></slab-color-wheel>`;

      const path = '/src/color-wheel.ts';
      await import(path);
    });

    await expect(page.locator('slab-color-wheel')).toHaveJSProperty(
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
      render(() => html`<slab-color-wheel></slab-color-wheel>`),
    ).rejects.toThrow();
  },
);

// Safari on iOS can scroll the page while a thumb is dragged, despite
// `touch-action: none`, unless "touchstart" is canceled. A plain event stands
// in for a touch, since not every browser here has `TouchEvent`.
test(
  'cancels "touchstart" on the wheel so dragging does not scroll the page',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-color-wheel label="Label"></slab-color-wheel>`,
    );

    const dispatchTouchStart = () => {
      return page.locator('[data-test="wheel"]').evaluate((element) => {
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
    await setProperty(page.locator('slab-color-wheel'), 'disabled', true);

    expect(await dispatchTouchStart()).toBe(false);
  },
);

test(
  'changes when a screenreader adjusts its thumb',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-wheel
          label="Label"
          value="#ff0000"
        ></slab-color-wheel>`,
    );

    const host = page.locator('slab-color-wheel');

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
      () => html`<slab-color-wheel label="Label"></slab-color-wheel>`,
    );

    // WebKit leaves `forced-color-adjust` out of computed styles.
    const adjust = await page
      .locator('[part~="track"]')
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
        html`<slab-color-wheel
          label="Label"
          value="#ff0000"
        ></slab-color-wheel>`,
    );

    const host = page.locator('slab-color-wheel');

    await setProperty(host, 'value', null);
    await expect(host).toHaveJSProperty('value', '#000000');
    await setProperty(host, 'value', undefined);
    await expect(host).toHaveJSProperty('value', '#000000');
  },
);
