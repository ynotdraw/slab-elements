import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type SignaturePad from './signature-pad.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () => html`<slab-signature-pad label="Label"></slab-signature-pad>`,
  );

  await expect(
    page.locator('slab-signature-pad'),
  ).toBeInTheCustomElementRegistry('slab-signature-pad');
});

test(
  'can be focused programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    await callMethod(page.locator('slab-signature-pad'), 'focus');

    await expect(page.getByRole('application')).toBeFocused();
  },
);

test(
  'draws the strokes it is given, and copies them in and out',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-signature-pad::part(pad) {
              block-size: 100px;
              inline-size: 200px;
            }
          </style>
          <slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    const result = await page
      .locator('slab-signature-pad')
      .evaluate((element: SignaturePad) => {
        const strokes = [
          [
            { x: 10, y: 10 },
            { x: 100, y: 50 },
          ],
          // Empty strokes are left out, since they draw nothing.
          [],
        ];

        element.strokes = strokes;

        // Changing what was given, or what's read back, changes nothing.
        strokes[0]?.push({ x: 0, y: 0 });
        element.strokes[0]?.push({ x: 0, y: 0 });

        return {
          isEmpty: element.matches(':state(empty)'),
          strokes: element.strokes,
          value: element.value,
        };
      });

    expect(result.strokes).toStrictEqual([
      [
        { x: 10, y: 10 },
        { x: 100, y: 50 },
      ],
    ]);

    expect(result.value).toMatch(/^data:image\/png;base64,/);
  },
);

test(
  'has an empty value until something is drawn',
  { tag: '@miscellaneous' },
  async ({ render, page, callMethod, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-signature-pad::part(pad) {
              block-size: 100px;
              inline-size: 200px;
            }
          </style>
          <slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    const host = page.locator('slab-signature-pad');

    await expect(host).toHaveJSProperty('value', '');

    await setProperty(host, 'strokes', [[{ x: 10, y: 10 }]]);

    expect(
      await host.evaluate((element: SignaturePad) => element.value),
    ).toMatch(/^data:image\/png;base64,/);

    // From code, as setting a native control's value is, so without events.
    await expect(host).not.toDispatchEvents(
      () => callMethod(host, 'clear'),
      [{ type: 'input' }, { type: 'change' }],
    );

    await expect(host).toHaveJSProperty('value', '');
  },
);

test(
  'has an empty value before it is first rendered',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    const result = await page.evaluate(() => {
      const element = document.createElement(
        'slab-signature-pad',
      ) as SignaturePad;

      element.strokes = [[{ x: 1, y: 1 }]];

      return {
        dataUrl: element.toDataURL(),
        strokes: element.strokes,
        value: element.value,
      };
    });

    // An image of nothing, as a native canvas gives before it's drawn on.
    expect(result.dataUrl).toMatch(/^data:image\/png;base64,/);
    expect(result.strokes).toStrictEqual([[{ x: 1, y: 1 }]]);
    expect(result.value).toBe('');
  },
);

test(
  'draws itself in other formats with `toDataURL()` and `toBlob()`',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-signature-pad::part(pad) {
              block-size: 100px;
              inline-size: 200px;
            }
          </style>
          <slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    const host = page.locator('slab-signature-pad');

    await setProperty(host, 'strokes', [[{ x: 10, y: 10 }]]);

    const result = await host.evaluate(async (element: SignaturePad) => {
      const blob = await new Promise<Blob | null>((resolve) => {
        element.toBlob(resolve, 'image/jpeg', 0.5);
      });

      return {
        blobType: blob?.type,
        jpeg: element.toDataURL('image/jpeg', 0.5).slice(0, 23),
        png: element.toDataURL().slice(0, 22),
      };
    });

    expect(result).toStrictEqual({
      blobType: 'image/jpeg',
      jpeg: 'data:image/jpeg;base64,',
      png: 'data:image/png;base64,',
    });
  },
);

test(
  'draws at the size of its pad and the resolution of the screen, and again as the pad resizes',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-signature-pad::part(pad) {
              block-size: 100px;
              inline-size: 200px;
            }
          </style>
          <slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    const host = page.locator('slab-signature-pad');

    await setProperty(host, 'strokes', [[{ x: 150, y: 80 }]]);

    const getSize = () => {
      return host.evaluate((element) => {
        const canvas = element.shadowRoot?.querySelector('canvas');

        return {
          height: (canvas?.height ?? 0) / devicePixelRatio,
          width: (canvas?.width ?? 0) / devicePixelRatio,
        };
      });
    };

    expect(await getSize()).toStrictEqual({ height: 100, width: 200 });

    await page.locator('style').evaluate((style) => {
      style.textContent =
        'slab-signature-pad::part(pad) { block-size: 200px; inline-size: 300px; }';
    });

    await expect.poll(getSize).toStrictEqual({ height: 200, width: 300 });

    // Drawn again, so what was drawn is still there.
    const alpha = await host.evaluate((element) => {
      const canvas = element.shadowRoot?.querySelector('canvas');
      const context = canvas?.getContext('2d');

      return (
        context?.getImageData(
          150 * devicePixelRatio,
          80 * devicePixelRatio,
          1,
          1,
        ).data[3] ?? -1
      );
    });

    expect(alpha).toBeGreaterThan(0);
  },
);

test(
  'inks in its color and its `--signature-pad-ink-width`',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-signature-pad {
              --signature-pad-ink-width: 20px;
              color: rgb(255, 0, 0);
            }

            slab-signature-pad::part(pad) {
              block-size: 100px;
              inline-size: 200px;
            }
          </style>
          <slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    const host = page.locator('slab-signature-pad');

    await setProperty(host, 'strokes', [
      [
        { x: 20, y: 50 },
        { x: 180, y: 50 },
      ],
    ]);

    const getPixel = (y: number) => {
      return host.evaluate((element, y) => {
        const canvas = element.shadowRoot?.querySelector('canvas');
        const context = canvas?.getContext('2d');

        return [
          ...(context?.getImageData(
            100 * devicePixelRatio,
            y * devicePixelRatio,
            1,
            1,
          ).data ?? []),
        ];
      }, y);
    };

    // 20 pixels wide, so 8 pixels from its middle is still ink.
    expect(await getPixel(58)).toStrictEqual([255, 0, 0, 255]);
    expect(await getPixel(70)).toStrictEqual([0, 0, 0, 0]);
  },
);

test(
  'hides its label visually when `hide-label` is set',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-signature-pad
          label="Label"
          hide-label
        ></slab-signature-pad>`,
    );

    const width = await page
      .locator('slab-signature-pad')
      .evaluate(
        (element) =>
          element.shadowRoot?.querySelector('[part~="label"]')?.clientWidth,
      );

    expect(width).toBeLessThanOrEqual(1);

    await expect(
      page.getByRole('application', { name: 'Label' }),
    ).toBeAttached();
  },
);

test(
  'sets a custom state for each of its states',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    const host = page.locator('slab-signature-pad');

    const matches = (state: string) => {
      return host.evaluate(
        (element, state) => element.matches(`:state(${state})`),
        state,
      );
    };

    expect(await matches('empty')).toBe(true);

    for (const state of ['disabled', 'readonly', 'required']) {
      await setProperty(host, state, true);
      expect(await matches(state)).toBe(true);

      await setProperty(host, state, false);
      expect(await matches(state)).toBe(false);
    }
  },
);

test(
  'keeps drawing at its size after it is moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-signature-pad::part(pad) {
              block-size: 100px;
              inline-size: 200px;
            }

            .wide slab-signature-pad::part(pad) {
              inline-size: 300px;
            }
          </style>
          <slab-signature-pad label="Label"></slab-signature-pad>
          <div class="wide"></div>`,
    );

    // Moving an element disconnects and connects it again.
    await page.evaluate(() => {
      const host = document.querySelector('slab-signature-pad');

      if (host) {
        document.querySelector('.wide')?.append(host);
      }
    });

    await expect
      .poll(() =>
        page
          .locator('slab-signature-pad')
          .evaluate(
            (element) =>
              (element.shadowRoot?.querySelector('canvas')?.width ?? 0) /
              devicePixelRatio,
          ),
      )
      .toBe(300);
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
      const path = '/src/signature-pad.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-signature-pad',
        class extends Component {},
      );

      document.body.innerHTML = `<acme-signature-pad label='Label'></acme-signature-pad>`;
    });

    await expect(
      page.locator('acme-signature-pad'),
    ).toBeInTheCustomElementRegistry('acme-signature-pad');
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
      document.body.innerHTML = `<slab-signature-pad label='Label' required></slab-signature-pad>`;

      const path = '/src/signature-pad.ts';
      await import(path);
    });

    await expect(page.locator('slab-signature-pad')).toHaveJSProperty(
      'validity.valueMissing',
      true,
    );
  },
);

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-signature-pad></slab-signature-pad>`),
    ).rejects.toThrow();
  },
);

// Safari on iOS can scroll the page while the pad is drawn on, despite
// `touch-action: none`, unless "touchstart" is canceled. A plain event stands
// in for a touch, since not every browser here has `TouchEvent`.
test(
  'cancels "touchstart" on the pad so drawing does not scroll the page',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    const host = page.locator('slab-signature-pad');

    const dispatchTouchStart = () => {
      return page.locator('[data-test="pad"]').evaluate((element) => {
        const event = new Event('touchstart', {
          bubbles: true,
          cancelable: true,
        });

        element.dispatchEvent(event);

        return event.defaultPrevented;
      });
    };

    expect(await dispatchTouchStart()).toBe(true);

    // Disabled or read-only, there's no drawing to protect, so a touch
    // scrolls as usual.
    await setProperty(host, 'disabled', true);
    expect(await dispatchTouchStart()).toBe(false);

    await setProperty(host, 'disabled', false);
    await setProperty(host, 'readonly', true);
    expect(await dispatchTouchStart()).toBe(false);
  },
);
