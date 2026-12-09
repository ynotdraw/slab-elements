import { html } from 'lit';
import { type Page, expect, test } from './playwright/test.js';

// Presses the middle of `locator` and drags it by `x` and `y`, in steps, but
// no further than the viewport's edges. Firefox doesn't dispatch a mouse's
// moves outside the viewport.
async function drag(
  page: Page,
  locator: ReturnType<Page['locator']>,
  x: number,
  y: number,
) {
  const box = await locator.boundingBox();
  const viewport = page.viewportSize();

  if (!box || !viewport) {
    throw new Error('Nothing to drag.');
  }

  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();

  await page.mouse.move(
    Math.min(Math.max(start.x + x, 1), viewport.width - 1),
    Math.min(Math.max(start.y + y, 1), viewport.height - 1),
    { steps: 4 },
  );

  await page.mouse.up();
}

test(
  'moves when its label is dragged',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-floating-panel label="Label" open x="100" y="100">
          Content
        </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');

    await expect(host).toDispatchEvents(
      () => drag(page, page.locator('[part~="label"]'), 50, 30),
      [
        {
          type: 'positionchange',
          bubbles: true,
          cancelable: false,
          composed: true,
        },
      ],
    );

    await expect(host).toHaveJSProperty('x', 150);
    await expect(host).toHaveJSProperty('y', 130);
    await expect(host).toHaveJSProperty('width', undefined);
  },
);

test(
  'moves from where its styles put it',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-floating-panel::part(dialog) {
              inset: 0;
              margin: auto;
            }
          </style>

          <slab-floating-panel label="Label" open>
            Content
          </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');
    const before = await page.getByTestId('dialog').boundingBox();

    await drag(page, page.getByRole('button', { name: 'Move' }), -20, 10);

    const after = await page.getByTestId('dialog').boundingBox();

    expect(
      Math.abs((after?.x ?? 0) - (before?.x ?? 0) + 20),
    ).toBeLessThanOrEqual(1);

    expect(
      Math.abs((after?.y ?? 0) - (before?.y ?? 0) - 10),
    ).toBeLessThanOrEqual(1);

    await expect(host).toHaveJSProperty('x', Math.round(after?.x ?? 0));
  },
);

test(
  'is kept inside the viewport as it’s moved',
  { tag: '@mouse' },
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
            x="100"
            y="100"
          >
            Content
          </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');
    const label = page.locator('[part~="label"]');

    await drag(page, label, -300, -300);
    await expect(host).toHaveJSProperty('x', 0);
    await expect(host).toHaveJSProperty('y', 0);

    await drag(page, label, 1000, 1000);
    await expect(host).toHaveJSProperty('x', 600);
    await expect(host).toHaveJSProperty('y', 500);
  },
);

test(
  'isn’t moved by a press on something in its label or its content',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-floating-panel open x="100" y="100">
          <div slot="label">Label <button type="button">Pin</button></div>
          <p>Content</p>
        </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');

    await expect(host).not.toDispatchEvents(async () => {
      await drag(page, page.getByRole('button', { name: 'Pin' }), 40, 40);
      await drag(page, page.getByText('Content'), 40, 40);
    }, [{ type: 'positionchange' }]);

    await expect(host).toHaveJSProperty('x', 100);
    await expect(host).toHaveJSProperty('y', 100);
  },
);

test(
  'isn’t moved by a press it isn’t moved by, or a right click',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-floating-panel label="Label" open x="100" y="100">
          Content
        </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');
    const label = page.locator('[part~="label"]');

    await expect(host).not.toDispatchEvents(async () => {
      await label.click();
      await label.click({ button: 'right' });
    }, [{ type: 'positionchange' }]);

    const box = await label.boundingBox();

    await page.mouse.move((box?.x ?? 0) + 10, (box?.y ?? 0) + 5);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move((box?.x ?? 0) + 60, (box?.y ?? 0) + 5);
    await page.mouse.up({ button: 'right' });

    await expect(host).toHaveJSProperty('x', 100);
  },
);

test(
  'shows it’s resizing while its resize handle is dragged',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-floating-panel label="Label" open x="100" y="100">
          Content
        </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');
    const handle = page.getByRole('button', { name: 'Resize' });
    const box = await handle.boundingBox();

    if (!box) {
      throw new Error('No handle.');
    }

    await page.mouse.move(box.x + 2, box.y + 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 12, box.y + 12);

    expect(
      await host.evaluate((element) => element.matches(':state(resizing)')),
    ).toBe(true);

    expect(
      await host.evaluate((element) => element.matches(':state(moving)')),
    ).toBe(false);

    await page.mouse.up();

    expect(
      await host.evaluate((element) => element.matches(':state(resizing)')),
    ).toBe(false);
  },
);

test(
  'resizes when its resize handle is dragged',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await page.setViewportSize({ height: 600, width: 800 });

    await render(
      () =>
        html`<style>
            slab-floating-panel::part(dialog) {
              border: 0;
              min-block-size: 80px;
              padding: 0;
            }

            slab-floating-panel::part(resize-handle) {
              inset: auto 0 0 auto;
              position: absolute;
            }
          </style>

          <slab-floating-panel
            height="100"
            label="Label"
            open
            width="200"
            x="100"
            y="100"
          >
            Content
          </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');
    const handle = page.getByRole('button', { name: 'Resize' });

    await expect(host).toDispatchEvents(
      () => drag(page, handle, 40, 20),
      [
        {
          type: 'sizechange',
          bubbles: true,
          cancelable: false,
          composed: true,
        },
      ],
    );

    await expect(host).toHaveJSProperty('width', 240);
    await expect(host).toHaveJSProperty('height', 120);
    await expect(host).toHaveJSProperty('x', 100);
    await expect(host).toHaveJSProperty('y', 100);

    // No bigger than the viewport leaves room for.
    await drag(page, handle, 1000, 1000);
    await expect(host).toHaveJSProperty('width', 700);
    await expect(host).toHaveJSProperty('height', 500);

    // No smaller than nothing, and its styles' minimum still holds.
    await drag(page, handle, -1000, -1000);
    await expect(host).toHaveJSProperty('width', 0);
    await expect(host).toHaveJSProperty('height', 0);
    await expect(page.getByTestId('dialog')).toHaveCSS('height', '80px');
  },
);

test(
  'resizes from its bottom left corner in a right-to-left page',
  { tag: '@mouse' },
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
            dir="rtl"
            height="100"
            label="Label"
            open
            width="200"
            x="300"
            y="100"
          >
            Content
          </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');
    const handle = page.getByRole('button', { name: 'Resize' });

    await drag(page, handle, -40, 20);

    await expect(host).toHaveJSProperty('width', 240);
    await expect(host).toHaveJSProperty('height', 120);
    await expect(host).toHaveJSProperty('x', 260);

    // No wider than the room to its left.
    await drag(page, handle, -1000, 0);
    await expect(host).toHaveJSProperty('width', 500);
    await expect(host).toHaveJSProperty('x', 0);
  },
);

test(
  'moves when an icon in its move handle is dragged',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-floating-panel label="Label" open x="100" y="100">
          <svg
            aria-hidden="true"
            data-test="icon"
            height="16"
            slot="move-icon"
            viewBox="0 0 16 16"
            width="16"
          >
            <rect height="16" width="16" />
          </svg>
          Content
        </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');

    await drag(page, page.getByTestId('icon'), 20, 10);

    await expect(host).toHaveJSProperty('x', 120);
    await expect(host).toHaveJSProperty('y', 110);
  },
);
