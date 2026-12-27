import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'moves between images with the arrow keys, Home and End',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" open>
          <div>One</div>
          <div>Two</div>
          <div>Three</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');

    await page.getByRole('button', { name: 'Close' }).focus();

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [{ type: 'change', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(host).toHaveJSProperty('index', 1);

    await page.keyboard.press('End');
    await expect(host).toHaveJSProperty('index', 2);

    await expect(host).not.toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [{ type: 'change' }],
    );

    await page.keyboard.press('ArrowLeft');
    await expect(host).toHaveJSProperty('index', 1);

    await page.keyboard.press('Home');
    await expect(host).toHaveJSProperty('index', 0);

    // Up and down are left alone while it isn't zoomed.
    await page.keyboard.press('ArrowDown');
    await expect(host).toHaveJSProperty('index', 0);
  },
);

test(
  'wraps with the arrow keys with `loop`',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" loop open>
          <div>One</div>
          <div>Two</div>
          <div>Three</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');

    await page.getByRole('button', { name: 'Close' }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(host).toHaveJSProperty('index', 2);

    await page.keyboard.press('ArrowRight');
    await expect(host).toHaveJSProperty('index', 0);
  },
);

test(
  'moves the other way with the arrow keys in a right-to-left page',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox dir="rtl" label="Photos" open>
          <div>One</div>
          <div>Two</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');

    await page.getByRole('button', { name: 'Close' }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(host).toHaveJSProperty('index', 1);

    await page.keyboard.press('ArrowRight');
    await expect(host).toHaveJSProperty('index', 0);
  },
);

test(
  'zooms with + and -, and back out with 0',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" open>
          <div>One</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');

    await page.getByRole('button', { name: 'Close' }).focus();

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('+'),
      [
        {
          type: 'zoomchange',
          bubbles: true,
          cancelable: false,
          composed: true,
        },
      ],
    );

    await expect(host).toHaveJSProperty('zoom', 2);

    await page.keyboard.press('=');
    await expect(host).toHaveJSProperty('zoom', 3);

    await page.keyboard.press('-');
    await expect(host).toHaveJSProperty('zoom', 2);

    await page.keyboard.press('0');
    await expect(host).toHaveJSProperty('zoom', 1);

    await expect(host).not.toDispatchEvents(
      () => page.keyboard.press('0'),
      [{ type: 'zoomchange' }],
    );
  },
);

test(
  'pans what is zoomed with the arrow keys, to its edges',
  { tag: '@keyboard' },
  async ({ render, page }) => {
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

          <slab-lightbox label="Photos" open zoom="2">
            <div class="image">One</div>
            <div class="image">Two</div>
          </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');
    const frame = page.getByTestId('current').locator('[part~="image"]');

    await page.getByRole('button', { name: 'Close' }).focus();

    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowUp');
    await expect(frame).toHaveAttribute('style', /--lightbox-x: ?50px;/);
    await expect(frame).toHaveAttribute('style', /--lightbox-y: ?50px;/);

    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(frame).toHaveAttribute('style', /--lightbox-x: ?100px;/);
    await expect(host).toHaveJSProperty('index', 0);
  },
);

test(
  'leaves keys to a field in an image, and to keys with modifiers',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" open>
          <figure>
            <div>One</div>
            <figcaption><input aria-label="Caption" /></figcaption>
          </figure>
          <div>Two</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');

    await page.getByRole('textbox').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('+');
    await expect(host).toHaveJSProperty('index', 0);
    await expect(host).toHaveJSProperty('zoom', 1);

    await page.getByRole('button', { name: 'Close' }).focus();

    for (const key of [
      'Alt+ArrowRight',
      'Control+ArrowRight',
      'Meta+ArrowRight',
    ]) {
      await page.keyboard.press(key);
    }

    await expect(host).toHaveJSProperty('index', 0);
  },
);

test(
  'leaves keys its page has handled, and keys while it is closed',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" open>
          <div>One</div>
          <div>Two</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');

    await page.getByText('One').evaluate((image) => {
      image.addEventListener('keydown', (event) => event.preventDefault());
      image.tabIndex = 0;
      image.focus();
    });

    await page.keyboard.press('ArrowRight');
    await expect(host).toHaveJSProperty('index', 0);

    await host.evaluate((element: HTMLElement & { close(): void }) => {
      element.close();

      element.dispatchEvent(
        new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' }),
      );
    });

    await expect(host).toHaveJSProperty('index', 0);
  },
);

test(
  'closes on Escape',
  { tag: '@keyboard' },
  async ({ render, page, callMethod }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos">
          <div>One</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');

    await callMethod(host, 'showModal');
    await page.keyboard.press('+');
    await page.keyboard.press('Escape');

    await expect(host).toHaveJSProperty('open', false);
    await expect(host).toHaveJSProperty('zoom', 1);
  },
);

test(
  'leaves the arrow keys to a video with controls',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Media" open>
          <video controls data-test="video"></video>
          <div>Two</div>
        </slab-lightbox>`,
    );

    await page.locator('[data-test="video"]').focus();
    await page.keyboard.press('ArrowRight');

    await expect(page.locator('slab-lightbox')).toHaveJSProperty('index', 0);
  },
);

test(
  'can be tabbed through',
  { tag: '@keyboard' },
  async ({ render, page, callMethod }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos">
          <div>One</div>
          <div>Two</div>
        </slab-lightbox>`,
    );

    await callMethod(page.locator('slab-lightbox'), 'showModal');
    await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();

    // The stage, so the images can be scrolled from the keyboard, as
    // Carousel's slides can.
    await page.keyboard.press('Tab');
    await expect(page.getByTestId('stage')).toBeFocused();

    await page.keyboard.press('Tab');

    await expect(
      page.getByRole('button', { name: 'Previous image' }),
    ).toBeFocused();

    await page.keyboard.press('Tab');

    await expect(
      page.getByRole('button', { name: 'Next image' }),
    ).toBeFocused();
  },
);

test(
  'scrolls a slide that isn’t zoomed from anywhere in it',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Attachments" open>
          <div aria-label="Report" data-zoom="none">
            <div style="block-size: 200rem;">One</div>
          </div>
          <div>Two</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');
    const current = page.getByTestId('current');

    // Headless, the dialog is as tall as what's in it.
    await page.getByTestId('stage').evaluate((stage) => {
      stage.style.blockSize = '20rem';
    });

    // Reachable, since not every browser makes what scrolls focusable.
    await expect(current).toHaveAttribute('tabindex', '0');

    const scrollTop = () => current.evaluate((element) => element.scrollTop);

    await page.getByRole('button', { name: 'Close' }).focus();

    await page.keyboard.press('ArrowDown');
    expect(await scrollTop()).toBe(50);

    await page.keyboard.press('ArrowUp');
    expect(await scrollTop()).toBe(0);

    await page.keyboard.press('PageDown');
    expect(await scrollTop()).toBeGreaterThan(200);

    await page.keyboard.press('PageUp');
    expect(await scrollTop()).toBe(0);

    await page.keyboard.press('+');
    await expect(host).toHaveJSProperty('zoom', 1);

    // Focus is kept in Lightbox, so its keys still work, when what had it is
    // moved away from.
    await current.press('ArrowRight');
    await expect(host).toHaveJSProperty('index', 1);
    await expect(page.getByTestId('stage')).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await expect(host).toHaveJSProperty('index', 0);
  },
);

test(
  'leaves keys pressed in a slide that isn’t zoomed to it',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Attachments" modal open>
          <div aria-label="Report" data-zoom="none">
            <button type="button">Next page</button>
          </div>
          <div>Two</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');
    const button = page.getByRole('button', { name: 'Next page' });

    // There's nothing to scroll, so there's nothing to reach.
    await expect(page.getByTestId('current')).not.toHaveAttribute('tabindex');

    await page.keyboard.press('ArrowDown');
    await expect(host).toHaveJSProperty('index', 0);

    await button.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('End');
    await expect(host).toHaveJSProperty('index', 0);

    // But they're not a trap.
    await page.keyboard.press('Tab');
    await expect(button).not.toBeFocused();

    await button.focus();
    await page.keyboard.press('Escape');
    await expect(host).toHaveJSProperty('open', false);
  },
);
