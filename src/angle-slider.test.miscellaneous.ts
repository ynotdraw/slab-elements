import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () => html`<slab-angle-slider label="Label"></slab-angle-slider>`,
  );

  await expect(
    page.locator('slab-angle-slider'),
  ).toBeInTheCustomElementRegistry('slab-angle-slider');
});

test(
  'can be focused programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-angle-slider label="Label"></slab-angle-slider>`,
    );

    await callMethod(page.locator('slab-angle-slider'), 'focus');

    await expect(page.getByRole('slider', { name: 'Label' })).toBeFocused();
  },
);

test(
  'takes its value from the attribute and keeps the attribute as it was',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-angle-slider label="Label" value="45"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');

    await expect(host).toHaveJSProperty('value', '45');

    await page.getByRole('slider', { name: 'Label' }).press('PageUp');

    // Like a native input: the attribute is the default value, the property is
    // the current one.
    await expect(host).toHaveJSProperty('value', '81');
    await expect(host).toHaveAttribute('value', '45');
  },
);

test(
  'goes around the circle, and takes a value that is not a number as 0',
  { tag: '@miscellaneous' },
  async ({ render, page, removeAttribute, setProperty }) => {
    await render(
      () =>
        html`<slab-angle-slider label="Label" value="-90"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');
    const slider = page.getByRole('slider', { name: 'Label' });

    await expect(host).toHaveJSProperty('value', '270');
    await expect(slider).toHaveValue('270');

    await setProperty(host, 'value', '360');
    await expect(host).toHaveJSProperty('value', '0');

    await setProperty(host, 'value', '725.4');
    await expect(host).toHaveJSProperty('value', '5');

    // Rounded to the nearest degree, which is 360, so 0.
    await setProperty(host, 'value', '359.6');
    await expect(host).toHaveJSProperty('value', '0');

    await setProperty(host, 'value', 'north');
    await expect(host).toHaveJSProperty('value', '0');

    await setProperty(host, 'value', '90');
    await removeAttribute(host, 'value');
    await expect(host).toHaveJSProperty('value', '0');
  },
);

test(
  'has a `valueAsNumber`',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-angle-slider label="Label" value="30"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');

    await expect(host).toHaveJSProperty('valueAsNumber', 30);

    await setProperty(host, 'valueAsNumber', -45);
    await expect(host).toHaveJSProperty('value', '315');
    await expect(host).toHaveJSProperty('valueAsNumber', 315);
  },
);

test(
  'snaps to `step`, and again when `step` changes',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute, setProperty }) => {
    await render(
      () =>
        html`<slab-angle-slider
          label="Label"
          step="15"
          value="50"
        ></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');
    const slider = page.getByRole('slider', { name: 'Label' });

    await expect(host).toHaveJSProperty('value', '45');
    await expect(slider).toHaveAttribute('step', '15');
    await expect(slider).toHaveAttribute('max', '345');

    // Snapped again from the angle asked for, not from the one it snapped to.
    await setProperty(host, 'step', 10);
    await expect(host).toHaveJSProperty('value', '50');

    // A step that doesn't go into 360 stops at its last step before it.
    await setProperty(host, 'step', 7);
    await expect(host).toHaveJSProperty('value', '49');
    await expect(slider).toHaveAttribute('max', '357');

    await setProperty(host, 'value', '359');
    await expect(host).toHaveJSProperty('value', '357');

    // A fraction is kept on the step rather than drifting off it.
    await setProperty(host, 'step', 0.1);
    await setProperty(host, 'value', '0.30000000000000004');
    await expect(host).toHaveJSProperty('value', '0.3');
    await expect(slider).toHaveAttribute('max', '359.9');

    // One that isn't a number above 0 is 1.
    await setAttribute(host, 'step', 'any');
    await setProperty(host, 'value', '12.4');
    await expect(host).toHaveJSProperty('value', '12');

    await setProperty(host, 'step', -5);
    await expect(slider).toHaveAttribute('step', '1');
    await expect(slider).toHaveAttribute('max', '359');
  },
);

test(
  'steps with `stepUp()` and `stepDown()`, around past either end',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-angle-slider
          label="Label"
          step="30"
          value="330"
        ></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');

    // Like a native input's, they dispatch no events.
    await expect(host).not.toDispatchEvents(
      () => callMethod(host, 'stepUp'),
      [{ type: 'input' }],
    );

    await expect(host).toHaveJSProperty('value', '0');

    await callMethod(host, 'stepDown', 2);
    await expect(host).toHaveJSProperty('value', '300');

    await callMethod(host, 'stepUp', 3);
    await expect(host).toHaveJSProperty('value', '30');

    await callMethod(host, 'stepDown');
    await expect(host).toHaveJSProperty('value', '0');
  },
);

test(
  'shows its angle in the dial, and reads it as `formatValue` says',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-angle-slider label="Label" value="90"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');
    const slider = page.getByRole('slider', { name: 'Label' });
    const text = page.locator('[data-test="value-text"]');

    await expect(text).toHaveText('90°');
    await expect(text).toHaveAttribute('aria-hidden', 'true');
    await expect(slider).toHaveAttribute('aria-valuetext', '90°');

    await host.evaluate((element) => {
      const directions = ['North', 'East', 'South', 'West'];

      Object.assign(element, {
        formatValue: (value: number) => directions[Math.round(value / 90) % 4],
      });
    });

    await expect(text).toHaveText('East');
    await expect(slider).toHaveAttribute('aria-valuetext', 'East');
  },
);

test(
  "turns its needle to its angle, with the thumb at the dial's edge",
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-angle-slider {
              display: block;
              inline-size: 200px;
            }

            slab-angle-slider::part(thumb) {
              block-size: 10px;
              inline-size: 10px;
            }
          </style>
          <slab-angle-slider label="Label"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');

    // The thumb's center, from the dial's center. Plus 0, since a rounded
    // -0.4 is -0, which isn't strictly 0.
    const read = async () => {
      const dial = await page.locator('[data-test="dial"]').boundingBox();
      const thumb = await page.locator('[part~="thumb"]').boundingBox();

      return {
        x:
          0 +
          Math.round(
            (thumb?.x ?? 0) +
              (thumb?.width ?? 0) / 2 -
              (dial?.x ?? 0) -
              (dial?.width ?? 0) / 2,
          ),
        y:
          0 +
          Math.round(
            (thumb?.y ?? 0) +
              (thumb?.height ?? 0) / 2 -
              (dial?.y ?? 0) -
              (dial?.height ?? 0) / 2,
          ),
      };
    };

    // Its top edge at the dial's, so its center 95 pixels from the dial's.
    expect(await read()).toStrictEqual({ x: 0, y: -95 });

    await setProperty(host, 'value', '90');
    expect(await read()).toStrictEqual({ x: 95, y: 0 });

    await setProperty(host, 'value', '180');
    expect(await read()).toStrictEqual({ x: 0, y: 95 });

    await setProperty(host, 'value', '270');
    expect(await read()).toStrictEqual({ x: -95, y: 0 });

    const property = await page
      .locator('[data-test="dial"]')
      .evaluate((element: HTMLElement) =>
        element.style.getPropertyValue('--angle-slider-value'),
      );

    expect(property).toBe('270');
  },
);

test(
  'turns its needle the same way when right-to-left',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-angle-slider {
              display: block;
              inline-size: 200px;
            }

            slab-angle-slider::part(thumb) {
              block-size: 10px;
              inline-size: 10px;
            }
          </style>
          <div dir="rtl">
            <slab-angle-slider label="Label" value="90"></slab-angle-slider>
          </div>`,
    );

    const dial = await page.locator('[data-test="dial"]').boundingBox();
    const thumb = await page.locator('[part~="thumb"]').boundingBox();

    expect(
      Math.round(
        (thumb?.x ?? 0) +
          (thumb?.width ?? 0) / 2 -
          (dial?.x ?? 0) -
          (dial?.width ?? 0) / 2,
      ),
    ).toBe(95);
  },
);

test(
  'hides its label visually when `hide-label` is set',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-angle-slider label="Label" hide-label></slab-angle-slider>`,
    );

    const width = await page
      .locator('slab-angle-slider')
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
      () => html`<slab-angle-slider label="Label"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');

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
      const path = '/src/angle-slider.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-angle-slider',
        class extends Component {},
      );

      document.body.innerHTML = `<acme-angle-slider label='Label'></acme-angle-slider>`;
    });

    await expect(
      page.locator('acme-angle-slider'),
    ).toBeInTheCustomElementRegistry('acme-angle-slider');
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
      document.body.innerHTML = `<slab-angle-slider label='Label' value='90'></slab-angle-slider>`;

      const path = '/src/angle-slider.ts';
      await import(path);
    });

    await expect(page.locator('slab-angle-slider')).toHaveJSProperty(
      'value',
      '90',
    );
  },
);

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-angle-slider></slab-angle-slider>`),
    ).rejects.toThrow();
  },
);

// Safari on iOS can scroll the page while a thumb is dragged, despite
// `touch-action: none`, unless "touchstart" is canceled. A plain event stands
// in for a touch, since not every browser here has `TouchEvent`.
test(
  'cancels "touchstart" on the dial so dragging does not scroll the page',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-angle-slider label="Label"></slab-angle-slider>`,
    );

    const dispatchTouchStart = () => {
      return page.locator('[data-test="dial"]').evaluate((element) => {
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
    await setProperty(page.locator('slab-angle-slider'), 'disabled', true);

    expect(await dispatchTouchStart()).toBe(false);
  },
);

test(
  'changes when a screenreader adjusts its thumb',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-angle-slider label="Label" value="90"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');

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

    await expect(host).toHaveJSProperty('value', '120');

    // To what it already is, nothing changes.
    await expect(host).not.toDispatchEvents(
      () => adjust('120'),
      [{ type: 'change' }],
    );
  },
);
