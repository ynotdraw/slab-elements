import { html } from 'lit';
import { type Page, expect, test } from './playwright/test.js';

// Presses the stage at `from`, from its middle, and drags it to `to`, in
// steps.
async function drag(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  const box = await page.getByTestId('stage').boundingBox();

  if (!box) {
    throw new Error('No stage.');
  }

  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  await page.mouse.move(x + from.x, y + from.y);
  await page.mouse.down();
  await page.mouse.move(x + to.x, y + to.y, { steps: 5 });
  await page.mouse.up();
}

// The text of what's assigned to the current image's frame.
function current(page: Page) {
  return page.getByTestId('current').evaluate((frame) =>
    frame
      .querySelector('slot')
      ?.assignedElements()
      .map((element) => element.textContent),
  );
}

test(
  'moves to the next and previous images with its buttons',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" open>
          <div>One</div>
          <div>Two</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');
    const next = page.getByRole('button', { name: 'Next image' });
    const previous = page.getByRole('button', { name: 'Previous image' });

    await expect(previous).toHaveAttribute('aria-disabled', 'true');

    await expect(host).toDispatchEvents(
      () => next.click(),
      [{ type: 'change', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(host).toHaveJSProperty('index', 1);
    expect(await current(page)).toStrictEqual(['Two']);
    await expect(next).toHaveAttribute('aria-disabled', 'true');

    // Forced because Playwright won't click what's `aria-disabled`.
    await expect(host).not.toDispatchEvents(
      () => next.click({ force: true }),
      [{ type: 'change' }],
    );

    await previous.click();
    await expect(host).toHaveJSProperty('index', 0);
  },
);

test('wraps with `loop`', { tag: '@mouse' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-lightbox label="Photos" loop open>
        <div>One</div>
        <div>Two</div>
        <div>Three</div>
      </slab-lightbox>`,
  );

  const host = page.locator('slab-lightbox');
  const previous = page.getByRole('button', { name: 'Previous image' });

  await expect(previous).toHaveAttribute('aria-disabled', 'false');

  await previous.click();
  await expect(host).toHaveJSProperty('index', 2);

  await page.getByRole('button', { name: 'Next image' }).click();
  await expect(host).toHaveJSProperty('index', 0);
});

test('zooms with its buttons', { tag: '@mouse' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-lightbox label="Photos" max-zoom="2.5" open>
        <div>One</div>
      </slab-lightbox>`,
  );

  const host = page.locator('slab-lightbox');
  const zoomIn = page.getByRole('button', { name: 'Zoom in' });
  const zoomOut = page.getByRole('button', { name: 'Zoom out' });

  await expect(zoomOut).toHaveAttribute('aria-disabled', 'true');

  await expect(host).toDispatchEvents(
    () => zoomIn.click(),
    [{ type: 'zoomchange', bubbles: true, cancelable: false, composed: true }],
  );

  await expect(host).toHaveJSProperty('zoom', 2);

  await zoomIn.click();
  await expect(host).toHaveJSProperty('zoom', 2.5);
  await expect(zoomIn).toHaveAttribute('aria-disabled', 'true');

  await expect
    .poll(() => host.evaluate((element) => element.matches(':state(max-zoom)')))
    .toBe(true);

  // Forced because Playwright won't click what's `aria-disabled`.
  await expect(host).not.toDispatchEvents(
    () => zoomIn.click({ force: true }),
    [{ type: 'zoomchange' }],
  );

  await zoomOut.click();
  await expect(host).toHaveJSProperty('zoom', 2);

  await zoomOut.click();
  await expect(host).toHaveJSProperty('zoom', 1);
  await expect(zoomOut).toHaveAttribute('aria-disabled', 'true');
});

test(
  'closes with its close button',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" open>
          <div>One</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');

    await expect(host).toDispatchEvents(
      () => page.getByRole('button', { name: 'Close' }).click(),
      [{ type: 'close', bubbles: false, cancelable: false, composed: false }],
    );

    await expect(host).toHaveJSProperty('open', false);
  },
);

test(
  'moves to the next image when swiped',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-lightbox::part(stage) {
              block-size: 400px;
              inline-size: 600px;
            }
          </style>

          <slab-lightbox label="Photos" open>
            <div>One</div>
            <div>Two</div>
          </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');

    await expect(host).toDispatchEvents(
      () => drag(page, { x: 100, y: 0 }, { x: -100, y: 10 }),
      [{ type: 'change', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(host).toHaveJSProperty('index', 1);

    await expect(page.getByTestId('current')).toHaveAttribute(
      'style',
      /--lightbox-swipe: ?0px;/,
    );

    await drag(page, { x: -100, y: 0 }, { x: 100, y: 0 });
    await expect(host).toHaveJSProperty('index', 0);
  },
);

test(
  'slides back when a swipe is short, canceled, or toward nothing',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-lightbox::part(stage) {
              block-size: 400px;
              inline-size: 600px;
            }
          </style>

          <slab-lightbox label="Photos" open>
            <div>One</div>
            <div>Two</div>
          </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');
    const frame = page.getByTestId('current');

    await drag(page, { x: 0, y: 0 }, { x: -30, y: 0 });
    await expect(host).toHaveJSProperty('index', 0);

    // Toward an image that isn't there, it gives a third as far.
    const box = await page.getByTestId('stage').boundingBox();
    const x = Number(box?.x) + Number(box?.width) / 2;
    const y = Number(box?.y) + Number(box?.height) / 2;

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 150, y, { steps: 5 });
    await expect(frame).toHaveAttribute('style', /--lightbox-swipe: ?50px;/);

    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(dragging)')),
      )
      .toBe(true);

    await page.mouse.up();
    await expect(host).toHaveJSProperty('index', 0);
    await expect(frame).toHaveAttribute('style', /--lightbox-swipe: ?0px;/);

    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(dragging)')),
      )
      .toBe(false);

    // Canceled, as when the browser takes a touch over, it slides back. The
    // mouse's pointer ID is read from its press, since it differs between
    // browsers.
    await page.getByTestId('stage').evaluate((stage: HTMLElement) => {
      stage.addEventListener(
        'pointerdown',
        (event) => {
          stage.dataset.pointerId = String(event.pointerId);
        },
        { once: true },
      );
    });

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 150, y, { steps: 5 });

    await page.getByTestId('stage').evaluate((stage) => {
      stage.dispatchEvent(
        new PointerEvent('pointercancel', {
          pointerId: Number(stage.dataset.pointerId),
        }),
      );
    });

    await page.mouse.up();
    await expect(host).toHaveJSProperty('index', 0);
    await expect(frame).toHaveAttribute('style', /--lightbox-swipe: ?0px;/);
  },
);

test(
  'swipes the other way in a right-to-left page',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-lightbox::part(stage) {
              block-size: 400px;
              inline-size: 600px;
            }
          </style>

          <slab-lightbox dir="rtl" label="Photos" open>
            <div>One</div>
            <div>Two</div>
          </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');

    const sides = await host.evaluate((element) =>
      [...element.children].map(
        (child) => child.assignedSlot?.parentElement?.style.cssText,
      ),
    );

    // The next image is on the left.
    expect(sides[1]).toContain('--lightbox-offset: -1');

    await drag(page, { x: -100, y: 0 }, { x: 100, y: 0 });
    await expect(host).toHaveJSProperty('index', 1);
  },
);

test(
  'zooms in and out where it is double-clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-lightbox::part(stage) {
              block-size: 400px;
              inline-size: 600px;
            }

            .image {
              block-size: 400px;
              inline-size: 600px;
            }
          </style>

          <slab-lightbox label="Photos" open>
            <div class="image">One</div>
          </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');
    const frame = page.getByTestId('current');
    const stage = page.getByTestId('stage');

    await expect(host).toDispatchEvents(
      () => stage.dblclick({ position: { x: 400, y: 100 } }),
      [
        {
          type: 'zoomchange',
          bubbles: true,
          cancelable: false,
          composed: true,
        },
      ],
    );

    // What was 100 pixels right of the middle and 100 up is still under the
    // pointer.
    await expect(host).toHaveJSProperty('zoom', 2);
    await expect(frame).toHaveAttribute('style', /--lightbox-x: ?-100px;/);
    await expect(frame).toHaveAttribute('style', /--lightbox-y: ?100px;/);

    await stage.dblclick({ position: { x: 400, y: 100 } });
    await expect(host).toHaveJSProperty('zoom', 1);
    await expect(frame).toHaveAttribute('style', /--lightbox-x: ?0px;/);
  },
);

test(
  'takes clicks far apart as single clicks',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-lightbox::part(stage) {
              block-size: 400px;
              inline-size: 600px;
            }
          </style>

          <slab-lightbox label="Photos" open>
            <div>One</div>
          </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');
    const stage = page.getByTestId('stage');

    await stage.click({ position: { x: 100, y: 100 } });
    await stage.click({ position: { x: 500, y: 300 } });
    await expect(host).toHaveJSProperty('zoom', 1);

    // Nor does a right click count.
    await stage.click({ button: 'right', position: { x: 100, y: 100 } });
    await stage.click({ button: 'right', position: { x: 100, y: 100 } });
    await expect(host).toHaveJSProperty('zoom', 1);
  },
);

test(
  'does nothing on a double click with zooming off',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" max-zoom="1" open>
          <div>One</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');

    await expect(host).not.toDispatchEvents(
      () => page.getByTestId('stage').dblclick(),
      [{ type: 'zoomchange' }],
    );
  },
);

test(
  'pans what is zoomed when dragged, to its edges',
  { tag: '@mouse' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-lightbox::part(stage) {
              block-size: 400px;
              inline-size: 600px;
            }

            .image {
              block-size: 300px;
              inline-size: 400px;
            }
          </style>

          <slab-lightbox label="Photos" open>
            <div class="image">One</div>
            <div class="image">Two</div>
          </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');
    const frame = page.getByTestId('current');

    await setProperty(host, 'zoom', 2);

    await expect(host).not.toDispatchEvents(
      () => drag(page, { x: 0, y: 0 }, { x: -60, y: 40 }),
      [{ type: 'change' }],
    );

    await expect(frame).toHaveAttribute('style', /--lightbox-x: ?-60px;/);
    await expect(frame).toHaveAttribute('style', /--lightbox-y: ?40px;/);

    await drag(page, { x: 0, y: 0 }, { x: -200, y: 200 });
    await expect(frame).toHaveAttribute('style', /--lightbox-x: ?-100px;/);
    await expect(frame).toHaveAttribute('style', /--lightbox-y: ?100px;/);
    await expect(host).toHaveJSProperty('index', 0);
  },
);

test(
  'zooms with Ctrl and the wheel, where the pointer is',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-lightbox::part(stage) {
              block-size: 400px;
              inline-size: 600px;
            }

            .image {
              block-size: 400px;
              inline-size: 600px;
            }
          </style>

          <slab-lightbox label="Photos" open>
            <div class="image">One</div>
          </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');
    const box = await page.getByTestId('stage').boundingBox();
    const x = Number(box?.x) + Number(box?.width) / 2;
    const y = Number(box?.y) + Number(box?.height) / 2;

    await page.mouse.move(x, y);
    await page.keyboard.down('Control');

    // Near 2, as browsers scale the wheel's distance a little differently.
    await expect(host).toDispatchEvents(
      () => page.mouse.wheel(0, -100 * Math.log(2)),
      [
        {
          type: 'zoomchange',
          bubbles: true,
          cancelable: false,
          composed: true,
        },
      ],
    );

    await expect
      .poll(() =>
        host.evaluate(
          (element: HTMLElement & { zoom: number }) => element.zoom,
        ),
      )
      .toBeCloseTo(2, 1);

    // Already all the way out, it doesn't zoom out further.
    await page.mouse.wheel(0, 1000);
    await expect(host).toHaveJSProperty('zoom', 1);

    await expect(host).not.toDispatchEvents(
      () => page.mouse.wheel(0, 1000),
      [{ type: 'zoomchange' }],
    );

    await page.keyboard.up('Control');
  },
);

test(
  'pans what is zoomed with the wheel, and leaves the wheel alone otherwise',
  { tag: '@mouse' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-lightbox::part(stage) {
              block-size: 400px;
              inline-size: 600px;
            }

            .image {
              block-size: 300px;
              inline-size: 400px;
            }
          </style>

          <slab-lightbox label="Photos" open>
            <div class="image">One</div>
          </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');
    const frame = page.getByTestId('current');

    await page.getByTestId('stage').hover();
    await page.mouse.wheel(30, 40);
    await expect(frame).toHaveAttribute('style', /--lightbox-x: ?0px;/);

    await setProperty(host, 'zoom', 2);
    await page.mouse.wheel(30, 40);
    await expect(frame).toHaveAttribute('style', /--lightbox-x: ?-30px;/);
    await expect(frame).toHaveAttribute('style', /--lightbox-y: ?-40px;/);
  },
);

test(
  'zooms where it is pinched, and moves with the pinch',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-lightbox::part(stage) {
              block-size: 400px;
              inline-size: 600px;
            }

            .image {
              block-size: 400px;
              inline-size: 600px;
            }
          </style>

          <slab-lightbox label="Photos" open>
            <div class="image">One</div>
          </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');
    const frame = page.getByTestId('current');
    const stage = page.getByTestId('stage');

    // Synthetic pointers aren't ones the browser knows, so they can't be
    // captured.
    await stage.evaluate((element) => {
      element.setPointerCapture = () => undefined;
    });

    const box = await stage.boundingBox();
    const x = Number(box?.x) + Number(box?.width) / 2;
    const y = Number(box?.y) + Number(box?.height) / 2;

    const pointer = (type: string, pointerId: number, dx: number, dy = 0) =>
      stage.evaluate(
        (element, init) => {
          element.dispatchEvent(
            new PointerEvent(init.type, {
              bubbles: true,
              clientX: init.clientX,
              clientY: init.clientY,
              pointerId: init.pointerId,
              pointerType: 'touch',
            }),
          );
        },
        { clientX: x + dx, clientY: y + dy, pointerId, type },
      );

    await expect(host).toDispatchEvents(async () => {
      await pointer('pointerdown', 1, -50);
      await pointer('pointerdown', 2, 50);

      // A third finger is left out of it.
      await pointer('pointerdown', 3, 0, 100);
      await pointer('pointermove', 1, -100);
      await pointer('pointermove', 2, 100);
      await pointer('pointermove', 3, 0, 150);

      await expect(host).toHaveJSProperty('zoom', 2);
      await expect(frame).toHaveAttribute('style', /--lightbox-x: ?0px;/);

      // Both fingers move down and to the right, and so does the image.
      await pointer('pointermove', 1, -80, 20);
      await pointer('pointermove', 2, 120, 20);
      await expect(frame).toHaveAttribute('style', /--lightbox-x: ?20px;/);
      await expect(frame).toHaveAttribute('style', /--lightbox-y: ?20px;/);

      await pointer('pointerup', 3, 0, 150);
      await pointer('pointerup', 2, 120, 20);

      // What's left of a pinch doesn't pan or swipe.
      await pointer('pointermove', 1, -300, 20);
      await expect(frame).toHaveAttribute('style', /--lightbox-x: ?20px;/);
      await pointer('pointerup', 1, -300, 20);
    }, [
      { type: 'zoomchange', bubbles: true, cancelable: false, composed: true },
    ]);

    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(dragging)')),
      )
      .toBe(false);

    // A pinch that ends where it started doesn't change the zoom.
    await expect(host).not.toDispatchEvents(async () => {
      await pointer('pointerdown', 4, -50);
      await pointer('pointerdown', 5, 50);
      await pointer('pointerup', 4, -50);
      await pointer('pointerup', 5, 50);
    }, [{ type: 'zoomchange' }]);

    // A pointer the stage doesn't know of is ignored.
    await pointer('pointermove', 9, 0);
    await pointer('pointerup', 9, 0);
    await expect(host).toHaveJSProperty('zoom', 2);
  },
);

test(
  'keeps a slotted image from being dragged out of it',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" open>
          <div draggable="true">One</div>
        </slab-lightbox>`,
    );

    const isCanceled = await page.getByText('One').evaluate((image) => {
      const event = new DragEvent('dragstart', {
        bubbles: true,
        cancelable: true,
        composed: true,
      });

      image.dispatchEvent(event);

      return event.defaultPrevented;
    });

    expect(isCanceled).toBe(true);
  },
);
