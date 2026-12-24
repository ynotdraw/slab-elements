import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { quadrants } from './playwright/images.js';

// Slab ships no styles, so the handles are as small as their content:
// nothing. A test that drags them gives them a size first. The image is shown
// at its own size, 400 by 200 pixels, so a pixel on the page is a pixel of the
// image, and the area starts at 320 by 160, at 40, 20.

test(
  'moves the area when it is dragged, and dispatches "change" once',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<style>
            slab-image-crop {
              margin: 20px;
            }
          </style>
          <slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    const host = page.locator('slab-image-crop');
    const area = page.getByRole('slider', { name: 'Crop area' });

    await expect(area).toBeAttached();

    const box = await host.boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    await page.mouse.move(x + 200, y + 100);
    await page.mouse.down();

    expect(
      await host.evaluate((element) => element.matches(':state(dragging)')),
    ).toBe(true);

    await expect(area).toBeFocused();

    await expect(host).toDispatchEvents(async () => {
      await page.mouse.move(x + 210, y + 105);

      // Past the image's edge, where it stops.
      await page.mouse.move(x + 300, y + 300);
    }, [{ type: 'input' }, { type: 'input' }]);

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '320 by 160 pixels, at 80, 40',
    );

    await expect(host).toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'change', bubbles: true, cancelable: false, composed: true }],
    );

    expect(
      await host.evaluate((element) => element.matches(':state(dragging)')),
    ).toBe(false);
  },
);

test(
  'does not dispatch "change" when a drag ends where it started',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    const host = page.locator('slab-image-crop');

    await expect(
      page.getByRole('slider', { name: 'Crop area' }),
    ).toBeAttached();

    const box = await host.boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    await expect(host).not.toDispatchEvents(async () => {
      await page.mouse.click(x + 200, y + 100);

      // Outside the area is only the image, which does nothing.
      await page.mouse.click(x + 10, y + 10);

      // Nor does any button but the main one.
      await page.mouse.click(x + 200, y + 100, { button: 'right' });
    }, [{ type: 'change' }]);

    await expect(
      page.getByRole('slider', { name: 'Crop area' }),
    ).toHaveAttribute('aria-valuetext', '320 by 160 pixels, at 40, 20');
  },
);

test(
  'resizes the area when an edge or a corner is dragged',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<style>
            /*
              Room around it, so a drag past its edge stays in the viewport.
              Firefox doesn't deliver a release outside the viewport here.
            */
            slab-image-crop {
              margin: 60px;
            }

            slab-image-crop::part(handle) {
              block-size: 10px;
              inline-size: 10px;
            }

            slab-image-crop::part(top) {
              inline-size: 100%;
            }
          </style>
          <slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    const host = page.locator('slab-image-crop');
    const area = page.getByRole('slider', { name: 'Crop area' });

    await expect(area).toBeAttached();

    const box = await host.boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    // The bottom right corner.
    await page.mouse.move(x + 360, y + 180);
    await page.mouse.down();
    await page.mouse.move(x + 300, y + 150);
    await page.mouse.up();

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '260 by 130 pixels, at 40, 20',
    );

    // A corner has no input of its own, so the area's is focused.
    await expect(area).toBeFocused();

    // The top left corner, past the image's edge, where it stops.
    await page.mouse.move(x + 40, y + 20);
    await page.mouse.down();
    await page.mouse.move(x - 50, y - 50);
    await page.mouse.up();

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '300 by 150 pixels, at 0, 0',
    );

    // The top edge, past the bottom, where it stops 10 pixels short.
    await page.mouse.move(x + 150, y);
    await page.mouse.down();
    await page.mouse.move(x + 150, y + 190);
    await page.mouse.up();

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '300 by 10 pixels, at 0, 140',
    );

    await expect(page.getByRole('slider', { name: 'Top edge' })).toBeFocused();
  },
);

test(
  'keeps to its aspect ratio as a corner is dragged',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<style>
            slab-image-crop::part(handle) {
              block-size: 10px;
              inline-size: 10px;
            }
          </style>
          <slab-image-crop
            alt="Quadrants"
            aspect-ratio="1"
            src=${src}
          ></slab-image-crop>`,
      { src: quadrants },
    );

    const host = page.locator('slab-image-crop');
    const area = page.getByRole('slider', { name: 'Crop area' });

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '160 by 160 pixels, at 120, 20',
    );

    const box = await host.boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    // It follows whichever way the pointer has gone further, as far as the
    // image allows.
    await page.mouse.move(x + 280, y + 180);
    await page.mouse.down();
    await page.mouse.move(x + 330, y + 190);

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '180 by 180 pixels, at 120, 20',
    );

    await page.mouse.move(x + 200, y + 170);

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '150 by 150 pixels, at 120, 20',
    );

    await page.mouse.up();
  },
);

test(
  'is not dragged when `disabled` is set',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop
          alt="Quadrants"
          disabled
          src=${src}
        ></slab-image-crop>`,
      { src: quadrants },
    );

    const host = page.locator('slab-image-crop');

    await expect(
      page.getByRole('slider', { name: 'Crop area' }),
    ).toBeAttached();

    const box = await host.boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    await expect(host).not.toDispatchEvents(async () => {
      await page.mouse.move(x + 200, y + 100);
      await page.mouse.down();
      await page.mouse.move(x + 250, y + 120);
      await page.mouse.up();
    }, [{ type: 'input' }]);

    expect(
      await host.evaluate((element) => element.matches(':state(disabled)')),
    ).toBe(true);
  },
);

// Playwright has no touchscreen drag in every browser, so the pointer events
// of one are dispatched instead. A dispatched pointer can't be captured, so
// capturing it is left out.
test(
  'follows only the touch that started a drag, and does not focus on touch',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    const host = page.locator('slab-image-crop');
    const area = page.getByRole('slider', { name: 'Crop area' });

    await expect(area).toBeAttached();

    const touch = (type: string, pointerId: number, x: number, y: number) =>
      host.evaluate(
        (element, { pointerId, type, x, y }) => {
          const container = element.shadowRoot?.querySelector<HTMLElement>(
            '[part~="container"]',
          );

          const selection = element.shadowRoot?.querySelector(
            '[part~="selection"]',
          );

          const box = element.getBoundingClientRect();

          // A dispatched pointer can't be captured, so the first finger, which
          // is the one that starts a drag, is said to be.
          if (container) {
            container.setPointerCapture = Boolean;
            container.hasPointerCapture = (id) => id === 11;
          }

          selection?.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              button: 0,
              cancelable: true,
              clientX: box.x + x,
              clientY: box.y + y,
              composed: true,
              isPrimary: pointerId === 11,
              pointerId,
              pointerType: 'touch',
            }),
          );
        },
        { pointerId, type, x, y },
      );

    await touch('pointerdown', 11, 200, 100);

    expect(
      await host.evaluate((element) => element.matches(':state(dragging)')),
    ).toBe(true);

    await expect(area).not.toBeFocused();

    // A second finger neither starts a drag of its own nor moves this one.
    await touch('pointerdown', 12, 100, 50);
    await touch('pointermove', 12, 150, 80);

    await touch('pointermove', 11, 210, 105);

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '320 by 160 pixels, at 50, 25',
    );

    // Nor does lifting it end this one.
    await expect(host).not.toDispatchEvents(
      () => touch('pointerup', 12, 150, 80),
      [{ type: 'change' }],
    );

    // Lifting the first ends it, even without "lostpointercapture".
    await expect(host).toDispatchEvents(
      () => touch('pointerup', 11, 210, 105),
      [{ type: 'change', bubbles: true, cancelable: false, composed: true }],
    );

    expect(
      await host.evaluate((element) => element.matches(':state(dragging)')),
    ).toBe(false);

    // A canceled touch ends its drag too, and moves nothing after.
    await touch('pointerdown', 13, 200, 100);
    await touch('pointercancel', 13, 200, 100);
    await touch('pointermove', 13, 100, 50);

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '320 by 160 pixels, at 50, 25',
    );
  },
);
