import { html } from 'lit';
import { type Page, expect, test } from './playwright/test.js';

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
  'renders each image in a frame of its own, inert but for the current one',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox index="1" label="Photos" open>
          <div>One</div>
          <div>Two</div>
          <div>Three</div>
        </slab-lightbox>`,
    );

    expect(await current(page)).toStrictEqual(['Two']);

    const inert = await page
      .locator('slab-lightbox')
      .evaluate((host) =>
        [...host.children].map((child) =>
          child.assignedSlot?.closest('[part~="slide"]')?.hasAttribute('inert'),
        ),
      );

    expect(inert).toStrictEqual([true, false, true]);
  },
);

test(
  'opens scrolled to the current image',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-lightbox::part(stage) {
              inline-size: 400px;
            }
          </style>

          <slab-lightbox index="2" label="Photos" open>
            <div>One</div>
            <div>Two</div>
            <div>Three</div>
          </slab-lightbox>`,
    );

    await expect
      .poll(() =>
        page.getByTestId('stage').evaluate((stage) => stage.scrollLeft),
      )
      .toBe(800);
  },
);

test(
  'keeps one image out of its other frames when it loops',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" loop open>
          <div>One</div>
        </slab-lightbox>`,
    );

    expect(await current(page)).toStrictEqual(['One']);

    await expect(page.getByRole('button', { name: 'Next image' })).toHaveCount(
      0,
    );
  },
);

test(
  'keeps `index` to an image that exists',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-lightbox index="9" label="Photos" open>
          <div>One</div>
          <div>Two</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');

    await expect(host).toHaveJSProperty('index', 1);

    await setProperty(host, 'index', -3);
    await expect(host).toHaveJSProperty('index', 0);

    await setProperty(host, 'index', 0.6);
    await expect(host).toHaveJSProperty('index', 1);
    expect(await current(page)).toStrictEqual(['Two']);
  },
);

test(
  'follows images as they are added and removed',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" open>
          <div>One</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');
    const counter = page.locator('[part~="counter"]');

    await expect(counter).toHaveText('1 of 1');

    await host.evaluate((element) => {
      const image = document.createElement('div');
      image.textContent = 'Two';
      element.append(image);
    });

    await expect(counter).toHaveText('1 of 2');

    await expect(
      page.getByRole('button', { name: 'Next image' }),
    ).toBeVisible();

    await host.evaluate((element) => {
      element.replaceChildren();
    });

    await expect(counter).toHaveText('');
    await expect(page.getByTestId('current')).toHaveCount(0);
  },
);

test(
  'assigns icons and its label by their `slot`, as they change',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox open>
          <div>One</div>
          <span id="photos">Photos</span>
        </slab-lightbox>`,
    );

    await expect(page.getByRole('dialog')).toHaveAccessibleName('');

    await page.locator('#photos').evaluate((label) => {
      label.slot = 'label';
    });

    await expect(page.getByRole('dialog')).toHaveAccessibleName('Photos');
    expect(await current(page)).toStrictEqual(['One']);
  },
);

test(
  'keeps `zoom` between 1 and `max-zoom`',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" open zoom="9">
          <div>One</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');

    await expect(host).toHaveJSProperty('zoom', 4);

    await setProperty(host, 'zoom', 0.5);
    await expect(host).toHaveJSProperty('zoom', 1);

    await setProperty(host, 'maxZoom', 0);
    await expect(host).toHaveJSProperty('maxZoom', 1);

    await setProperty(host, 'zoom', 2);
    await expect(host).toHaveJSProperty('zoom', 1);
  },
);

test(
  'zooms from the middle when `zoom` is set, without "zoomchange"',
  { tag: '@miscellaneous' },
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
    const frame = page.getByTestId('current').locator('[part~="image"]');

    await expect(host).not.toDispatchEvents(
      () => setProperty(host, 'zoom', 2),
      [{ type: 'zoomchange' }],
    );

    await expect(frame).toHaveAttribute('style', /--lightbox-zoom: ?2;/);
    await expect(frame).toHaveAttribute('style', /--lightbox-x: ?0px;/);

    await expect
      .poll(() => host.evaluate((element) => element.matches(':state(zoomed)')))
      .toBe(true);

    // Panned to a corner, then zoomed out a little, it stays in proportion.
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(frame).toHaveAttribute('style', /--lightbox-x: ?-100px;/);
    await expect(frame).toHaveAttribute('style', /--lightbox-y: ?-100px;/);

    // Now as wide as the stage, it's in the middle across, and as far down
    // as it goes.
    await setProperty(host, 'zoom', 1.5);
    await expect(frame).toHaveAttribute('style', /--lightbox-x: ?0px;/);
    await expect(frame).toHaveAttribute('style', /--lightbox-y: ?-25px;/);

    await setProperty(host, 'zoom', 4);
    await page.keyboard.press('ArrowRight');
    await setProperty(host, 'zoom', 3);
    await expect(frame).toHaveAttribute('style', /--lightbox-x: ?-37.5px;/);
  },
);

test(
  'zooms back out when it moves to another image or closes',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty, callMethod }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" open zoom="3">
          <div>One</div>
          <div>Two</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');

    await setProperty(host, 'index', 1);
    await expect(host).toHaveJSProperty('zoom', 1);

    await expect
      .poll(() => host.evaluate((element) => element.matches(':state(zoomed)')))
      .toBe(false);

    await setProperty(host, 'zoom', 3);
    await callMethod(host, 'close');
    await expect(host).toHaveJSProperty('zoom', 1);
  },
);

test(
  'focuses its close button when it opens',
  { tag: '@miscellaneous' },
  async ({ render, page, callMethod }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos">
          <img alt="One" />
        </slab-lightbox>`,
    );

    await callMethod(page.locator('slab-lightbox'), 'showModal');
    await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();
  },
);

test(
  'focuses what is autofocused when it opens',
  { tag: '@miscellaneous' },
  async ({ render, page, callMethod }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos">
          <figure>
            <img alt="One" />
            <figcaption><a href="#credit">Credit</a></figcaption>
          </figure>
        </slab-lightbox>`,
    );

    await page.locator('a').evaluate((link) => {
      link.setAttribute('autofocus', '');
    });

    await callMethod(page.locator('slab-lightbox'), 'showModal');
    await expect(page.getByRole('link', { name: 'Credit' })).toBeFocused();
  },
);

test(
  'stops following its images once it is removed',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" open>
          <div>One</div>
        </slab-lightbox>`,
    );

    const count = await page.locator('slab-lightbox').evaluate(async (host) => {
      const element = host as HTMLElement & { updateComplete: Promise<void> };

      host.remove();
      host.append(document.createElement('div'));
      await new Promise((resolve) => setTimeout(resolve, 50));
      document.body.append(host);
      await element.updateComplete;

      return host.shadowRoot?.querySelector('[part~="counter"]')?.textContent;
    });

    expect(count?.trim()).toBe('1 of 2');
  },
);

// Safari's VoiceOver doesn't announce images that scroll in a live region. A
// stand-in for `ariaNotify()` too, since not every browser has one, and a real
// one can't be listened to.
test(
  'announces the image the user moves to in WebKit',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" modal open>
          <img alt="One" />
          <img alt="Two" />
          <div></div>
        </slab-lightbox>`,
    );

    await page.evaluate(() => {
      const announcements: string[] = [];

      Object.assign(globalThis, { announcements });

      Object.defineProperty(navigator, 'userAgent', {
        configurable: true,
        value:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
      });

      Object.defineProperty(Element.prototype, 'ariaNotify', {
        configurable: true,
        value(message: string) {
          announcements.push(message);
        },
      });
    });

    const announcements = () =>
      page.evaluate(
        () =>
          (globalThis as unknown as { announcements: string[] }).announcements,
      );

    const next = page.getByRole('button', { name: 'Next image' });

    await next.click();
    await next.click();
    expect(await announcements()).toStrictEqual(['2 of 3, Two', '3 of 3']);

    // Once it's there, scrolled back, as a swipe does.
    await expect(page.getByTestId('current')).toBeInViewport({ ratio: 0.9 });

    await page.getByTestId('stage').evaluate((element) => {
      element.dispatchEvent(new WheelEvent('wheel'));
      element.scrollTo({ behavior: 'instant', left: 0 });
    });

    await expect
      .poll(announcements)
      .toStrictEqual(['2 of 3, Two', '3 of 3', '1 of 3, One']);
  },
);

test(
  'leaves announcing images to its live region outside WebKit',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" modal open>
          <img alt="One" />
          <img alt="Two" />
        </slab-lightbox>`,
    );

    await page.evaluate(() => {
      const announcements: string[] = [];

      Object.assign(globalThis, { announcements });

      Object.defineProperty(navigator, 'userAgent', {
        configurable: true,
        value:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
      });

      Object.defineProperty(Element.prototype, 'ariaNotify', {
        configurable: true,
        value(message: string) {
          announcements.push(message);
        },
      });
    });

    const announcements = () =>
      page.evaluate(
        () =>
          (globalThis as unknown as { announcements: string[] }).announcements,
      );

    await page.getByRole('button', { name: 'Next image' }).click();
    await expect(page.locator('slab-lightbox')).toHaveJSProperty('index', 1);
    expect(await announcements()).toStrictEqual([]);
  },
);

test(
  'follows `data-zoom` as it changes',
  { tag: '@miscellaneous' },
  async ({ removeAttribute, render, page, setAttribute, setProperty }) => {
    await render(
      () =>
        html`<slab-lightbox label="Attachments" open>
          <div data-test="slide-content">One</div>
        </slab-lightbox>`,
    );

    const host = page.locator('slab-lightbox');
    const content = page.getByTestId('slide-content');

    await setProperty(host, 'zoom', 2);
    await setAttribute(content, 'data-zoom', 'none');
    await expect(host).toHaveJSProperty('zoom', 1);

    await expect(page.getByTestId('current')).toHaveAttribute(
      'part',
      'slide scrollable',
    );

    await setProperty(host, 'zoom', 2);
    await expect(host).toHaveJSProperty('zoom', 1);

    await removeAttribute(content, 'data-zoom');
    await setProperty(host, 'zoom', 2);
    await expect(host).toHaveJSProperty('zoom', 2);
  },
);

// Nothing could reach it to stop it.
test(
  'pauses what is heard in a slide when it is moved from or closed',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-lightbox label="Attachments" open>
          <video controls data-test="video" data-zoom="none"></video>
          <figure>
            <audio controls data-test="audio"></audio>
            <video data-test="muted" .muted=${true}></video>
          </figure>
        </slab-lightbox>`,
    );

    await page.evaluate(() => {
      const paused: (string | undefined)[] = [];

      Object.assign(globalThis, { paused });

      HTMLMediaElement.prototype.pause = function () {
        paused.push(this.dataset.test);
      };
    });

    const paused = () =>
      page.evaluate(
        () => (globalThis as unknown as { paused: string[] }).paused,
      );

    const host = page.locator('slab-lightbox');

    await setProperty(host, 'index', 1);
    await expect.poll(paused).toStrictEqual(['video']);

    await callMethod(host, 'close');
    await expect.poll(paused).toStrictEqual(['video', 'audio']);
  },
);
