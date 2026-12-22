import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { silence } from './playwright/media.js';

test(
  'can be played and paused with Enter and Space, and tabbed through',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <video src=${silence(30)}></video>
        </slab-media-controls>`,
      { silence },
    );

    await page.locator('video').evaluate((video: HTMLVideoElement) => {
      video.addTextTrack('captions');
    });

    await expect(page.getByRole('slider', { name: 'Seek' })).toBeEnabled();

    // Firefox makes the video focusable, ahead of the controls.
    await page.getByRole('button', { name: 'Play' }).focus();

    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Pause' })).toBeFocused();

    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Play' })).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('slider', { name: 'Seek' })).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Mute' })).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('slider', { name: 'Volume' })).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Captions' })).toBeFocused();

    await page.keyboard.press('Tab');

    await expect(
      page.getByRole('button', { name: 'Full screen' }),
    ).toBeFocused();
  },
);

test(
  'seeks five seconds at a time with the arrow keys',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <audio src=${silence(12)}></audio>
        </slab-media-controls>`,
      { silence },
    );

    const seek = page.getByRole('slider', { name: 'Seek' });

    const currentTime = () =>
      page
        .locator('audio')
        .evaluate((audio: HTMLMediaElement) => audio.currentTime);

    await expect(seek).toBeEnabled();
    await seek.focus();

    await page.keyboard.press('ArrowRight');
    await expect.poll(currentTime).toBe(5);
    await expect(seek).toHaveValue('5');

    await page.keyboard.press('ArrowUp');
    await expect.poll(currentTime).toBe(10);

    // Up to the end, and no further.
    await page.keyboard.press('ArrowRight');
    await expect.poll(currentTime).toBe(12);

    await page.keyboard.press('ArrowLeft');
    await expect.poll(currentTime).toBe(7);

    await page.keyboard.press('ArrowDown');
    await expect.poll(currentTime).toBe(2);

    // Down to the start, and no further.
    await page.keyboard.press('ArrowLeft');
    await expect.poll(currentTime).toBe(0);

    // Home and End are the input's own.
    await page.keyboard.press('End');
    await expect.poll(currentTime).toBe(12);

    await page.keyboard.press('Home');
    await expect.poll(currentTime).toBe(0);
  },
);

test(
  'seeks the other way with the left and right arrow keys when right to left',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<div dir="rtl">
          <slab-media-controls>
            <audio src=${silence(12)}></audio>
          </slab-media-controls>
        </div>`,
      { silence },
    );

    const seek = page.getByRole('slider', { name: 'Seek' });

    const currentTime = () =>
      page
        .locator('audio')
        .evaluate((audio: HTMLMediaElement) => audio.currentTime);

    await expect(seek).toBeEnabled();
    await seek.focus();

    await page.keyboard.press('ArrowLeft');
    await expect.poll(currentTime).toBe(5);

    await page.keyboard.press('ArrowRight');
    await expect.poll(currentTime).toBe(0);
  },
);

test(
  'sets the volume with the arrow keys',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      ({ silence }) =>
        html`<slab-media-controls>
          <audio src=${silence(5)}></audio>
        </slab-media-controls>`,
      { silence },
    );

    await page.getByRole('slider', { name: 'Volume' }).focus();
    await page.keyboard.press('ArrowLeft');

    await expect
      .poll(() =>
        page
          .locator('audio')
          .evaluate((audio: HTMLMediaElement) => audio.volume),
      )
      // A media element's volume is a 32-bit float in WebKit.
      .toBeCloseTo(0.95);
  },
);
