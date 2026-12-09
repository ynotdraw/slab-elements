import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { quadrants } from './playwright/images.js';

// The image is 400 by 200 pixels, so a step is 4 pixels across and 2 down,
// and the area starts at 320 by 160, at 40, 20.

test(
  'dispatches "input" and "change" events when stepped with the keyboard',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    const host = page.locator('slab-image-crop');

    await page.getByRole('slider', { name: 'Crop area' }).focus();

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    // At the edge, there's nowhere to move to.
    await page.keyboard.press('End');

    await expect(host).not.toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [{ type: 'input' }],
    );

    // Nor for keys it doesn't take.
    await expect(host).not.toDispatchEvents(
      () => page.keyboard.press('a'),
      [{ type: 'input' }],
    );
  },
);

test(
  'moves the area with the arrow keys, Page Up, Page Down, Home and End',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    const area = page.getByRole('slider', { name: 'Crop area' });

    const expectCrop = (text: string) =>
      expect(area).toHaveAttribute('aria-valuetext', text);

    await area.press('ArrowRight');
    await expectCrop('320 by 160 pixels, at 44, 20');

    await area.press('ArrowDown');
    await expectCrop('320 by 160 pixels, at 44, 22');

    await area.press('ArrowLeft');
    await area.press('ArrowUp');
    await expectCrop('320 by 160 pixels, at 40, 20');

    // Ten steps, but no further than the image's edge.
    await area.press('PageDown');
    await expectCrop('320 by 160 pixels, at 40, 40');

    await area.press('PageUp');
    await expectCrop('320 by 160 pixels, at 40, 20');

    await area.press('Home');
    await expectCrop('320 by 160 pixels, at 0, 20');

    await area.press('End');
    await expectCrop('320 by 160 pixels, at 80, 20');
  },
);

test(
  'moves its top and bottom edges up and down',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    const area = page.getByRole('slider', { name: 'Crop area' });
    const top = page.getByRole('slider', { name: 'Top edge' });
    const bottom = page.getByRole('slider', { name: 'Bottom edge' });

    // Up is up, though it's a lower value.
    await top.press('ArrowUp');
    await expect(top).toHaveValue('18');

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '320 by 162 pixels, at 40, 18',
    );

    await top.press('ArrowDown');
    await expect(top).toHaveValue('20');

    await top.press('PageDown');
    await expect(top).toHaveValue('40');

    await top.press('PageUp');
    await expect(top).toHaveValue('20');

    await top.press('Home');
    await expect(top).toHaveValue('0');

    // No closer to the bottom than 10 pixels.
    await top.press('End');
    await expect(top).toHaveValue('170');
    await expect(bottom).toHaveValue('180');

    await bottom.press('ArrowDown');
    await expect(bottom).toHaveValue('182');

    await bottom.press('ArrowUp');
    await bottom.press('PageUp');
    await expect(bottom).toHaveValue('180');

    await bottom.press('PageDown');
    await bottom.press('End');
    await expect(bottom).toHaveValue('200');

    await bottom.press('Home');
    await expect(bottom).toHaveValue('180');
    await expect(top).toHaveValue('170');
  },
);

test(
  'moves its left and right edges as a range input steps',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    const left = page.getByRole('slider', { name: 'Left edge' });
    const right = page.getByRole('slider', { name: 'Right edge' });

    // Right and Up are toward the higher value, which is rightward.
    await right.press('ArrowRight');
    await expect(right).toHaveValue('364');

    await right.press('ArrowLeft');
    await expect(right).toHaveValue('360');

    await right.press('ArrowUp');
    await expect(right).toHaveValue('364');

    await right.press('ArrowDown');
    await expect(right).toHaveValue('360');

    await right.press('PageUp');
    await expect(right).toHaveValue('400');

    await right.press('PageDown');
    await expect(right).toHaveValue('360');

    await right.press('End');
    await expect(right).toHaveValue('400');

    // No closer to the left edge than 10 pixels.
    await right.press('Home');
    await expect(right).toHaveValue('50');

    await left.press('ArrowLeft');
    await expect(left).toHaveValue('36');

    await left.press('ArrowRight');
    await expect(left).toHaveValue('40');

    await left.press('Home');
    await expect(left).toHaveValue('0');

    await left.press('End');
    await expect(left).toHaveValue('40');
  },
);

test(
  'keeps to its aspect ratio as its edges move',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop
          alt="Quadrants"
          aspect-ratio="1"
          src=${src}
        ></slab-image-crop>`,
      { src: quadrants },
    );

    const area = page.getByRole('slider', { name: 'Crop area' });

    // A square as tall as most of the image, centered.
    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '160 by 160 pixels, at 120, 20',
    );

    // An edge keeps the area centered the other way.
    await page.getByRole('slider', { name: 'Right edge' }).press('ArrowRight');

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '164 by 164 pixels, at 120, 18',
    );

    // As far as it goes, which is as tall as the image.
    await page.getByRole('slider', { name: 'Right edge' }).press('End');

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '200 by 200 pixels, at 120, 0',
    );

    await page.getByRole('slider', { name: 'Top edge' }).press('End');

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '10 by 10 pixels, at 215, 190',
    );

    await page.getByRole('slider', { name: 'Left edge' }).press('Home');

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      '200 by 200 pixels, at 25, 0',
    );
  },
);
