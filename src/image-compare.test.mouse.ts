import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type ImageCompare from './image-compare.js';
import secondFinger from './playwright/second-finger.js';

// Slab ships no styles, so a comparison is as big as what's slotted into it.
// Each test's comparison is 400 pixels wide, so each 4 pixels is a percent.
test(
  'moves its divider to where it is pressed, and as it is dragged',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare style="inline-size: 400px">
          <div slot="before" style="block-size: 200px">Before</div>
          <div slot="after" style="block-size: 200px">After</div>
        </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');
    const box = await host.boundingBox();
    const x = box?.x ?? 0;
    const y = (box?.y ?? 0) + 100;

    await page.mouse.move(x + 100, y);

    await expect(host).toDispatchEvents(async () => {
      await page.mouse.down();
      await page.mouse.move(x + 300, y);
      await page.mouse.up();
    }, [
      { type: 'input', bubbles: true, cancelable: false, composed: true },
      { type: 'input', bubbles: true, cancelable: false, composed: true },
      { type: 'change', bubbles: true, cancelable: false, composed: true },
    ]);

    await expect(host).toHaveJSProperty('value', 75);
    await expect(page.getByRole('slider')).toBeFocused();
  },
);

test(
  'moves its divider up and down when `orientation` is "horizontal"',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare
          orientation="horizontal"
          style="inline-size: 400px"
        >
          <div slot="before" style="block-size: 400px">Before</div>
          <div slot="after" style="block-size: 400px">After</div>
        </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');
    const box = await host.boundingBox();
    const x = (box?.x ?? 0) + 200;
    const y = box?.y ?? 0;

    await page.mouse.move(x, y + 100);
    await page.mouse.down();

    await expect(host).toHaveJSProperty('value', 25);

    await page.mouse.move(x, y + 200);
    await page.mouse.up();

    await expect(host).toHaveJSProperty('value', 50);
  },
);

test(
  'measures its divider from the right when right-to-left',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare dir="rtl" style="inline-size: 400px">
          <div slot="before" style="block-size: 200px">Before</div>
          <div slot="after" style="block-size: 200px">After</div>
        </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');
    const box = await host.boundingBox();

    await page.mouse.click((box?.x ?? 0) + 100, (box?.y ?? 0) + 100);

    await expect(host).toHaveJSProperty('value', 75);
  },
);

test(
  'stops its divider at either edge when dragged past it',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare style="inline-size: 400px">
          <div slot="before" style="block-size: 200px">Before</div>
          <div slot="after" style="block-size: 200px">After</div>
        </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');
    const box = await host.boundingBox();
    const x = (box?.x ?? 0) + 200;
    const y = (box?.y ?? 0) + 100;

    await page.mouse.move(x, y);
    await page.mouse.down();

    await page.mouse.move(x + 1000, y);
    await expect(host).toHaveJSProperty('value', 100);

    await page.mouse.move(x - 1000, y);
    await expect(host).toHaveJSProperty('value', 0);

    await page.mouse.up();
  },
);

test(
  'does not dispatch "change" when pressed where its divider already is',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare style="inline-size: 400px">
          <div slot="before" style="block-size: 200px">Before</div>
          <div slot="after" style="block-size: 200px">After</div>
        </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');
    const box = await host.boundingBox();

    await expect(host).not.toDispatchEvents(
      () => page.mouse.click((box?.x ?? 0) + 200, (box?.y ?? 0) + 100),
      [{ type: 'input' }, { type: 'change' }],
    );
  },
);

test(
  'does not move its divider when pressed with a button other than the main one',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare style="inline-size: 400px">
          <div slot="before" style="block-size: 200px">Before</div>
          <div slot="after" style="block-size: 200px">After</div>
        </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');
    const box = await host.boundingBox();

    await page.mouse.click((box?.x ?? 0) + 100, (box?.y ?? 0) + 100, {
      button: 'right',
    });

    await expect(host).toHaveJSProperty('value', 50);
  },
);

test(
  'cannot be moved when disabled',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare disabled style="inline-size: 400px">
          <div slot="before" style="block-size: 200px">Before</div>
          <div slot="after" style="block-size: 200px">After</div>
        </slab-image-compare>`,
    );

    const host = page.locator('slab-image-compare');
    const box = await host.boundingBox();
    const x = (box?.x ?? 0) + 100;
    const y = (box?.y ?? 0) + 100;

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 100, y);
    await page.mouse.up();

    await expect(host).toHaveJSProperty('value', 50);
  },
);

test(
  'does not mark its handle as having visible focus when pressed',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare style="inline-size: 400px">
          <div slot="before" style="block-size: 200px">Before</div>
          <div slot="after" style="block-size: 200px">After</div>
        </slab-image-compare>`,
    );

    await page.locator('slab-image-compare').click();

    await expect(page.getByRole('slider')).toBeFocused();

    await expect(page.locator('[part~="handle"]')).toHaveAttribute(
      'part',
      'handle',
    );
  },
);

test(
  'does not drag a slotted image out of it',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare style="inline-size: 400px">
          <img
            alt="Before"
            slot="before"
            src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='200'/%3E"
          />
          <img
            alt="After"
            slot="after"
            src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='200'/%3E"
          />
        </slab-image-compare>`,
    );

    const isCanceled = await page
      .getByRole('img', { name: 'Before' })
      .evaluate((element) => {
        const event = new DragEvent('dragstart', {
          bubbles: true,
          cancelable: true,
          composed: true,
        });

        element.dispatchEvent(event);

        return event.defaultPrevented;
      });

    expect(isCanceled).toBe(true);
  },
);

test(
  'keeps to the finger that started a drag',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-image-compare {
              display: block;
              inline-size: 200px;
              margin: 20px;
            }
          </style>
          <slab-image-compare
            ><div slot="before" style="block-size: 100px">Before</div>
            <div slot="after" style="block-size: 100px">
              After
            </div></slab-image-compare
          >`,
    );

    const host = page.locator('slab-image-compare');
    const target = page.locator('[part="container"]');
    const box = await target.boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    await page.mouse.move(x + 20, y + 50);
    await page.mouse.down();

    const value = await host.evaluate((element: ImageCompare) => element.value);

    await secondFinger(target, x + 180, y + 50);
    await expect(host).toHaveJSProperty('value', value);

    await expect(host).toDispatchEvents(async () => {
      await page.mouse.move(x + 140, y + 50);
      await page.mouse.up();
    }, [{ type: 'input' }, { type: 'change' }]);

    await expect(host).not.toHaveJSProperty('value', value);
  },
);
