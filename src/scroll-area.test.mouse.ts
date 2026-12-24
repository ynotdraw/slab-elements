import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type ScrollArea from './scroll-area.js';
import secondFinger from './playwright/second-finger.js';

// Slab ships no styles, so a scrollbar is as thin as its content: nothing.
// Tests give the host and the scrollbars a size. The viewport is 100 pixels
// tall and shows a quarter of what's 400 pixels tall, so the thumb is a
// quarter of its 100-pixel track, and each pixel it's dragged scrolls the
// viewport 4.

test(
  'scrolls when its thumb is dragged',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-scroll-area {
              block-size: 100px;
              inline-size: 200px;
            }

            slab-scroll-area::part(scrollbar) {
              inline-size: 10px;
            }
          </style>

          <slab-scroll-area label="Label">
            <div style="block-size: 400px">Content</div>
          </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');
    const thumb = page.locator('[part~="thumb"][part~="vertical"]');

    await expect(thumb).toHaveCSS('height', '25px');

    const box = await thumb.boundingBox();
    const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;

    // Over the thumb first, which does nothing until it's pressed.
    await page.mouse.move(x, y);
    await expect(host).toHaveJSProperty('scrollTop', 0);

    await page.mouse.down();

    expect(
      await host.evaluate((element) => element.matches(':state(dragging)')),
    ).toBe(true);

    await page.mouse.move(x, y + 25);
    await expect(host).toHaveJSProperty('scrollTop', 100);

    // Past the end of the track, where it stops.
    await page.mouse.move(x, y + 200);
    await expect(host).toHaveJSProperty('scrollTop', 300);

    await page.mouse.up();

    expect(
      await host.evaluate((element) => element.matches(':state(dragging)')),
    ).toBe(false);

    // Not after it's let go of.
    await page.mouse.move(x, y);
    await expect(host).toHaveJSProperty('scrollTop', 300);
  },
);

test(
  'jumps to where its track is pressed',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-scroll-area {
              block-size: 100px;
              inline-size: 200px;
            }

            slab-scroll-area::part(scrollbar) {
              inline-size: 10px;
            }
          </style>

          <slab-scroll-area label="Label">
            <div style="block-size: 400px">Content</div>
          </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');
    const scrollbar = page.locator('[part~="scrollbar"][part~="vertical"]');

    await expect(scrollbar).toBeVisible();

    const box = await scrollbar.boundingBox();
    const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
    const y = box?.y ?? 0;

    // The thumb is centered on the pointer, 50 pixels down: its top at 37.5,
    // half of its 75 pixels of travel, so halfway down the 300 to scroll.
    await page.mouse.move(x, y + 50);
    await page.mouse.down();
    await expect(host).toHaveJSProperty('scrollTop', 150);

    // And dragged from there.
    await page.mouse.move(x, y + 60);
    await expect(host).toHaveJSProperty('scrollTop', 190);
    await page.mouse.up();
  },
);

test(
  'scrolls sideways when its horizontal thumb is dragged',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-scroll-area {
              inline-size: 200px;
            }

            slab-scroll-area::part(scrollbar) {
              block-size: 10px;
            }
          </style>

          <slab-scroll-area label="Label">
            <div style="inline-size: 800px">Content</div>
          </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');
    const thumb = page.locator('[part~="thumb"][part~="horizontal"]');

    await expect(thumb).toHaveCSS('width', '50px');

    const box = await thumb.boundingBox();
    const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 50, y);
    await page.mouse.up();

    // A pixel of the 150 the thumb moves is 4 of the 600 to scroll.
    await expect(host).toHaveJSProperty('scrollLeft', 200);
  },
);

test(
  'jumps to where its horizontal track is pressed when right-to-left',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-scroll-area {
              inline-size: 200px;
            }

            slab-scroll-area::part(scrollbar) {
              block-size: 10px;
            }
          </style>

          <slab-scroll-area label="Label" dir="rtl">
            <div style="inline-size: 800px">Content</div>
          </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');
    const scrollbar = page.locator('[part~="scrollbar"][part~="horizontal"]');
    const thumb = page.locator('[part~="thumb"][part~="horizontal"]');

    await expect(thumb).toHaveCSS('width', '50px');

    const box = await scrollbar.boundingBox();
    const x = box?.x ?? 0;
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;

    // Centered on the pointer, 25 pixels from the left, puts the thumb at the
    // far left, where a right-to-left viewport ends.
    await page.mouse.move(x + 25, y);
    await page.mouse.down();
    await page.mouse.up();

    await expect(host).toHaveJSProperty('scrollLeft', -600);
    await expect(thumb).toHaveCSS('translate', '-150px');
  },
);

test(
  'does nothing when its scrollbar is right-clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-scroll-area {
              block-size: 100px;
            }

            slab-scroll-area::part(scrollbar) {
              inline-size: 10px;
            }
          </style>

          <slab-scroll-area label="Label">
            <div style="block-size: 400px">Content</div>
          </slab-scroll-area>`,
    );

    const host = page.locator('slab-scroll-area');
    const scrollbar = page.locator('[part~="scrollbar"][part~="vertical"]');

    await scrollbar.click({ button: 'right', position: { x: 5, y: 90 } });

    await expect(host).toHaveJSProperty('scrollTop', 0);

    expect(
      await host.evaluate((element) => element.matches(':state(dragging)')),
    ).toBe(false);
  },
);

test(
  'scrolls with the wheel over what is in it and over its scrollbars',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-scroll-area {
              block-size: 100px;
            }

            slab-scroll-area::part(scrollbar) {
              inline-size: 10px;
            }
          </style>

          <slab-scroll-area label="Label">
            <div style="block-size: 400px">Content</div>
          </slab-scroll-area>
          <div style="block-size: 200vh"></div>`,
    );

    const host = page.locator('slab-scroll-area');
    const scrollbar = page.locator('[part~="scrollbar"][part~="vertical"]');

    await scrollbar.hover();
    await page.mouse.wheel(0, 50);

    await expect(host).toHaveJSProperty('scrollTop', 50);

    // Not the page, as the wheel over a native scrollbar doesn't.
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    const box = await host.boundingBox();

    await page.mouse.move(
      (box?.x ?? 0) + (box?.width ?? 0) / 2,
      (box?.y ?? 0) + (box?.height ?? 0) / 2,
    );

    await page.mouse.wheel(0, 50);

    await expect(host).toHaveJSProperty('scrollTop', 100);
  },
);

test(
  'keeps to the finger that started a drag',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-scroll-area {
              inline-size: 200px;
              margin: 20px;
            }
            slab-scroll-area {
              block-size: 100px;
            }
            slab-scroll-area::part(scrollbar) {
              inline-size: 10px;
            }
          </style>
          <slab-scroll-area label="Label"
            ><div style="block-size: 400px">Content</div></slab-scroll-area
          >`,
    );

    const host = page.locator('slab-scroll-area');
    const target = page.locator('[part~="scrollbar"][part~="vertical"]');

    // Sized once it's been measured.
    await expect(page.locator('[part~="thumb"][part~="vertical"]')).toHaveCSS(
      'height',
      '25px',
    );

    const box = await target.boundingBox();
    const x = box?.x ?? 0;
    const y = box?.y ?? 0;

    await page.mouse.move(x + 5, y + 10);
    await page.mouse.down();

    const value = await host.evaluate(
      (element: ScrollArea) => element.scrollTop,
    );

    await secondFinger(target, x + 5, y + 90);
    await expect(host).toHaveJSProperty('scrollTop', value);

    await page.mouse.move(x + 5, y + 35);
    await page.mouse.up();

    await expect(host).not.toHaveJSProperty('scrollTop', value);
  },
);
