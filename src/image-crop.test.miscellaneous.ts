import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { quadrants } from './playwright/images.js';

// The image is 400 by 200 pixels: red at the top left, green at the top
// right, blue at the bottom left and white at the bottom right. The area
// starts at 320 by 160, at 40, 20.

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-image-crop></slab-image-crop>`);

  await expect(page.locator('slab-image-crop')).toBeInTheCustomElementRegistry(
    'slab-image-crop',
  );
});

test(
  'can be focused programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    const area = page.getByRole('slider', { name: 'Crop area' });

    await expect(area).toBeAttached();
    await callMethod(page.locator('slab-image-crop'), 'focus');
    await expect(area).toBeFocused();
  },
);

test(
  'dispatches "load" once its image has loaded and its area is on it',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-image-crop alt="Quadrants"></slab-image-crop>`,
    );

    const host = page.locator('slab-image-crop');

    await expect(host).toHaveJSProperty('naturalWidth', 0);
    await expect(host).toHaveJSProperty('naturalHeight', 0);

    const crop = await host.evaluate(async (element, url) => {
      const loaded = new Promise<Event>((resolve) => {
        element.addEventListener('load', resolve, { once: true });
      });

      element.setAttribute('src', url);

      const event = await loaded;

      return {
        bubbles: event.bubbles,
        hasArea: Boolean(
          element.shadowRoot?.querySelector('[part~="selection"]'),
        ),
        rect: (
          element as HTMLElement & { crop: DOMRectReadOnly }
        ).crop.toJSON() as object,
      };
    }, quadrants);

    // Like a native image's, it doesn't bubble.
    expect(crop).toStrictEqual({
      bubbles: false,
      hasArea: true,
      rect: {
        bottom: 180,
        height: 160,
        left: 40,
        right: 360,
        top: 20,
        width: 320,
        x: 40,
        y: 20,
      },
    });

    await expect(host).toHaveJSProperty('naturalWidth', 400);
    await expect(host).toHaveJSProperty('naturalHeight', 200);
  },
);

test(
  'dispatches "error" when its image fails to load',
  { tag: '@miscellaneous' },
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

    const bubbles = await host.evaluate(async (element) => {
      const failed = new Promise<Event>((resolve) => {
        element.addEventListener('error', resolve, { once: true });
      });

      element.setAttribute('src', 'data:image/png;base64,AAAA');

      const event = await failed;

      return event.bubbles;
    });

    expect(bubbles).toBe(false);

    // There's no image to crop, so there's no area.
    await expect(page.getByRole('slider', { name: 'Crop area' })).toHaveCount(
      0,
    );

    await expect(host).toHaveJSProperty('naturalWidth', 0);
  },
);

test(
  'starts its area where `crop` is set before its image loads',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-image-crop alt="Quadrants"></slab-image-crop>`,
    );

    const host = page.locator('slab-image-crop');

    const before = await host.evaluate(
      (element: HTMLElement & { crop: DOMRectInit }) => {
        element.crop = { x: 10, y: 10, width: 100, height: 50 };

        return (element.crop as DOMRectReadOnly).toJSON() as object;
      },
    );

    expect(before).toMatchObject({ x: 10, y: 10, width: 100, height: 50 });

    await host.evaluate((element, url) => {
      element.setAttribute('src', url);
    }, quadrants);

    await expect(
      page.getByRole('slider', { name: 'Crop area' }),
    ).toHaveAttribute('aria-valuetext', '100 by 50 pixels, at 10, 10');
  },
);

test(
  'keeps `crop` inside its image and to its aspect ratio',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    const host = page.locator('slab-image-crop');
    const area = page.getByRole('slider', { name: 'Crop area' });

    await expect(area).toBeAttached();

    const setCrop = (crop: DOMRectInit) =>
      host.evaluate((element: HTMLElement & { crop: DOMRectInit }, crop) => {
        element.crop = crop;
      }, crop);

    // Setting it doesn't dispatch "input" or "change", as a native input's
    // `value` doesn't.
    await expect(host).not.toDispatchEvents(
      () => setCrop({ x: 350, y: -20, width: 100.4, height: 80 }),
      [{ type: 'input' }],
    );

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '100 by 80 pixels, at 300, 0',
    );

    // Missing members are 0, as in a `DOMRect`, and no smaller than 10 pixels.
    await setCrop({});

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '10 by 10 pixels, at 0, 0',
    );

    // Bigger than the image, it's the image.
    await setCrop({ x: 0, y: 0, width: 1000, height: 1000 });

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '400 by 200 pixels, at 0, 0',
    );

    // At an aspect ratio, it's as big as it can be inside what was set.
    await host.evaluate((element) => {
      element.setAttribute('aspect-ratio', '1');
    });

    await setCrop({ x: 0, y: 0, width: 300, height: 100 });

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '100 by 100 pixels, at 0, 0',
    );
  },
);

test(
  'takes `aspect-ratio` as CSS does, and starts again when it changes',
  { tag: '@miscellaneous' },
  async ({ removeAttribute, render, page, setAttribute }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    const host = page.locator('slab-image-crop');
    const area = page.getByRole('slider', { name: 'Crop area' });

    await expect(area).toBeAttached();
    await expect(host).toHaveJSProperty('aspectRatio', undefined);

    await setAttribute(host, 'aspect-ratio', '16 / 9');
    await expect(host).toHaveJSProperty('aspectRatio', 16 / 9);

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '284 by 160 pixels, at 58, 20',
    );

    await setAttribute(host, 'aspect-ratio', '2');
    await expect(host).toHaveJSProperty('aspectRatio', 2);

    // Like CSS, one that isn't a positive number is no ratio at all.
    for (const ratio of ['0', '-1', 'square', '1 / 0', '']) {
      await setAttribute(host, 'aspect-ratio', ratio);
      await expect(host).toHaveJSProperty('aspectRatio', undefined);
    }

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '320 by 160 pixels, at 40, 20',
    );

    await setAttribute(host, 'aspect-ratio', '1');
    await removeAttribute(host, 'aspect-ratio');
    await expect(host).toHaveJSProperty('aspectRatio', undefined);
  },
);

test(
  'draws what is in its area onto a canvas',
  { tag: '@miscellaneous' },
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

    // The bottom right quarter, and a little of the others.
    const drawn = await host.evaluate(
      (
        element: HTMLElement & {
          crop: DOMRectInit;
          toCanvas: () => HTMLCanvasElement;
        },
      ) => {
        element.crop = { x: 190, y: 90, width: 210, height: 110 };

        const canvas = element.toCanvas();
        const context = canvas.getContext('2d');

        const color = (x: number, y: number) =>
          [...(context?.getImageData(x, y, 1, 1).data ?? [])].join(',');

        return {
          bottomRight: color(209, 109),
          height: canvas.height,
          topLeft: color(0, 0),
          width: canvas.width,
        };
      },
    );

    expect(drawn).toStrictEqual({
      bottomRight: '255,255,255,255',
      height: 110,
      topLeft: '255,0,0,255',
      width: 210,
    });
  },
);

test(
  'throws from `toCanvas()` until its image loads',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-image-crop></slab-image-crop>`);

    const error = await page
      .locator('slab-image-crop')
      .evaluate((element: HTMLElement & { toCanvas: () => unknown }) => {
        try {
          element.toCanvas();
          return '';
        } catch (error) {
          return error instanceof DOMException
            ? error.name
            : 'Not a DOMException';
        }
      });

    expect(error).toBe('InvalidStateError');
  },
);

test(
  'starts its area again when a new image loads',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    const host = page.locator('slab-image-crop');
    const area = page.getByRole('slider', { name: 'Crop area' });

    await area.press('Home');

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '320 by 160 pixels, at 0, 20',
    );

    // A 100 by 100 pixel image.
    await host.evaluate(async (element) => {
      const canvas = document.createElement('canvas');

      canvas.width = 100;
      canvas.height = 100;

      const loaded = new Promise((resolve) => {
        element.addEventListener('load', resolve, { once: true });
      });

      element.setAttribute('src', canvas.toDataURL());
      await loaded;
    });

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '80 by 80 pixels, at 10, 10',
    );
  },
);

test(
  'changes when a screenreader adjusts its inputs',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    const host = page.locator('slab-image-crop');
    const area = page.getByRole('slider', { name: 'Crop area' });

    // What a screenreader on a phone does after a swipe up: it sets the range
    // input's value and dispatches "input" and "change" from it.
    const adjust = (name: string, value: string) =>
      page
        .getByRole('slider', { name })
        .evaluate((input: HTMLInputElement, value) => {
          input.value = value;

          input.dispatchEvent(
            new Event('input', { bubbles: true, composed: true }),
          );

          input.dispatchEvent(new Event('change', { bubbles: true }));
        }, value);

    await expect(host).toDispatchEvents(
      () => adjust('Crop area', '50'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '320 by 160 pixels, at 50, 20',
    );

    await adjust('Bottom edge', '150');

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '320 by 130 pixels, at 50, 20',
    );

    // To what it already is, nothing changes.
    await expect(host).not.toDispatchEvents(
      () => adjust('Bottom edge', '150'),
      [{ type: 'change' }],
    );
  },
);

test(
  'has a `focus-visible` part on what the keyboard focused',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<button type="button">Before</button>
          <slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    await expect(
      page.getByRole('slider', { name: 'Crop area' }),
    ).toBeAttached();

    await page.getByRole('button').focus();

    await page.keyboard.press('Tab');

    await expect(page.locator('[part~="focus-visible"]')).toHaveAttribute(
      'part',
      'selection focus-visible',
    );

    await page.keyboard.press('Tab');

    await expect(page.locator('[part~="focus-visible"]')).toHaveAttribute(
      'part',
      'handle top focus-visible',
    );

    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('[part~="focus-visible"]')).toHaveCount(0);
  },
);

// Safari on iOS can scroll the page while the area is dragged, despite
// `touch-action: none`, unless "touchstart" is canceled. A plain event stands
// in for a touch, since not every browser here has `TouchEvent`.
test(
  'cancels "touchstart" on the area so dragging does not scroll the page',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    await expect(
      page.getByRole('slider', { name: 'Crop area' }),
    ).toBeAttached();

    const dispatchTouchStart = (selector: string) => {
      return page.locator(selector).evaluate((element) => {
        const event = new Event('touchstart', {
          bubbles: true,
          cancelable: true,
        });

        element.dispatchEvent(event);

        return event.defaultPrevented;
      });
    };

    expect(await dispatchTouchStart('[part~="selection"]')).toBe(true);

    // Outside the area, a touch scrolls as usual.
    expect(await dispatchTouchStart('[part~="image"]')).toBe(false);

    // And disabled, there's no drag to protect.
    await setProperty(page.locator('slab-image-crop'), 'disabled', true);

    expect(await dispatchTouchStart('[part~="selection"]')).toBe(false);
  },
);
