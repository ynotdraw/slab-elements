import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type FloatingPanel from './floating-panel.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () => html`<slab-floating-panel label="Label"></slab-floating-panel>`,
  );

  await expect(
    page.locator('slab-floating-panel'),
  ).toBeInTheCustomElementRegistry('slab-floating-panel');
});

test(
  'opens without being modal when `open` is set',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-floating-panel label="Label" open>
          Content
        </slab-floating-panel>`,
    );

    await expect(page.getByTestId('dialog')).toBeVisible();
    await expect(page.locator('[data-test="dialog"]:modal')).toHaveCount(0);

    await expect(page.locator('slab-floating-panel')).toHaveJSProperty(
      'closedby',
      'closerequest',
    );
  },
);

test(
  'is put where `x`, `y`, `width` and `height` say, over its styles',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-floating-panel::part(dialog) {
              block-size: 100px;
              inline-size: 100px;
              inset: 0;
              margin: auto;
            }
          </style>

          <slab-floating-panel
            height="150"
            label="Label"
            open
            width="200"
            x="30"
            y="40"
          >
            Content
          </slab-floating-panel>`,
    );

    await expect(page.getByTestId('dialog')).toHaveCSS('left', '30px');
    await expect(page.getByTestId('dialog')).toHaveCSS('top', '40px');
    await expect(page.getByTestId('dialog')).toHaveCSS('width', '200px');
    await expect(page.getByTestId('dialog')).toHaveCSS('height', '150px');

    const box = await page.getByTestId('dialog').boundingBox();

    expect(box).toStrictEqual({ height: 150, width: 200, x: 30, y: 40 });
  },
);

test(
  'is left to its styles when `x`, `y`, `width` and `height` are unset or not numbers',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-floating-panel::part(dialog) {
              block-size: 100px;
              inline-size: 120px;
              inset: 10px auto auto 20px;
              margin: 0;
            }
          </style>

          <slab-floating-panel
            height="150"
            label="Label"
            open
            width="200"
            x="30"
            y="40"
          >
            Content
          </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');
    const dialog = page.getByTestId('dialog');

    await expect(dialog).toHaveCSS('left', '30px');

    await host.evaluate((element: HTMLElement) => {
      element.setAttribute('x', 'left');
      element.setAttribute('height', 'tall');
    });

    await expect(dialog).toHaveCSS('left', '20px');
    await expect(dialog).toHaveCSS('height', '100px');

    await setProperty(host, 'y', undefined);
    await setProperty(host, 'width', undefined);

    await expect(dialog).toHaveCSS('top', '10px');
    await expect(dialog).toHaveCSS('width', '120px');
    await expect(dialog).not.toHaveAttribute('style', /left|top|width|height/);
  },
);

test(
  'is moved back inside the viewport when the viewport shrinks',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.setViewportSize({ height: 600, width: 800 });

    await render(
      () =>
        html`<style>
            slab-floating-panel::part(dialog) {
              border: 0;
              padding: 0;
            }
          </style>

          <slab-floating-panel
            height="100"
            label="Label"
            open
            width="200"
            x="500"
            y="400"
          >
            Content
          </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');

    await page.setViewportSize({ height: 450, width: 600 });

    await expect(host).toHaveJSProperty('x', 400);
    await expect(host).toHaveJSProperty('y', 350);
  },
);

test(
  'is left where its styles put it when the viewport shrinks, until it’s moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.setViewportSize({ height: 600, width: 800 });

    await render(
      () =>
        html`<slab-floating-panel label="Label" open>
            Content
          </slab-floating-panel>

          <slab-floating-panel id="closed" label="Label" x="700" y="500">
            Content
          </slab-floating-panel>`,
    );

    await page.setViewportSize({ height: 450, width: 600 });

    await expect(page.locator('slab-floating-panel').first()).toHaveJSProperty(
      'x',
      undefined,
    );

    // A closed one has nowhere to be measured, so it's left until it opens.
    await expect(page.locator('#closed')).toHaveJSProperty('x', 700);
  },
);

test(
  'stops a move when it’s closed or removed partway through',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-floating-panel label="Label" open x="100" y="100">
          Content
        </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');
    const label = page.locator('[part~="label"]');
    const box = await label.boundingBox();

    if (!box) {
      throw new Error('No label.');
    }

    await page.mouse.move(box.x + 10, box.y + 5);
    await page.mouse.down();
    await page.mouse.move(box.x + 30, box.y + 25);

    await expect(host).toHaveJSProperty('x', 120);

    expect(
      await host.evaluate((element) => element.matches(':state(moving)')),
    ).toBe(true);

    await expect(host).not.toDispatchEvents(async () => {
      await host.evaluate<void, void, FloatingPanel>((element) => {
        element.close();
      });

      await page.mouse.up();
    }, [{ type: 'positionchange' }]);

    expect(
      await host.evaluate((element) => element.matches(':state(moving)')),
    ).toBe(false);

    await host.evaluate<void, void, FloatingPanel>((element) => {
      element.show();
    });

    await page.mouse.move(box.x + 30, box.y + 25);
    await page.mouse.down();
    await page.mouse.move(box.x + 40, box.y + 25);

    await expect(host).toHaveJSProperty('x', 130);

    await host.evaluate((element) => {
      const parent = element.parentElement;

      element.remove();
      parent?.append(element);
    });

    expect(
      await host.evaluate((element) => element.matches(':state(moving)')),
    ).toBe(false);

    await page.mouse.up();
  },
);

test(
  'finishes a move when it loses the pointer',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-floating-panel label="Label" open x="100" y="100">
          Content
        </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');
    const box = await page.locator('[part~="label"]').boundingBox();

    if (!box) {
      throw new Error('No label.');
    }

    await page.mouse.move(box.x + 10, box.y + 5);
    await page.mouse.down();
    await page.mouse.move(box.x + 30, box.y + 5);

    await expect(host).toHaveJSProperty('x', 120);

    // As when the browser takes the pointer away, such as for a touch that
    // turns into a scroll.
    // The capture is lost as the pointer next moves, as it is natively.
    await expect(host).toDispatchEvents(async () => {
      await page.getByTestId('dialog').evaluate((dialog) => {
        for (const id of [0, 1]) {
          if (dialog.hasPointerCapture(id)) {
            dialog.releasePointerCapture(id);
          }
        }
      });

      await page.mouse.move(box.x + 40, box.y + 5);
    }, [
      {
        type: 'positionchange',
        bubbles: true,
        cancelable: false,
        composed: true,
      },
    ]);

    expect(
      await host.evaluate((element) => element.matches(':state(moving)')),
    ).toBe(false);

    await page.mouse.up();
  },
);
