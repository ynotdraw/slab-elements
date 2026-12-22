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
  'renders only the current image and the ones either side of it',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox index="1" label="Photos" open>
          <div>One</div>
          <div>Two</div>
          <div>Three</div>
          <div>Four</div>
        </slab-lightbox>`,
    );

    expect(await current(page)).toStrictEqual(['Two']);

    const assigned = await page.locator('slab-lightbox').evaluate((host) =>
      [...host.children].map((child) => {
        const frame = child.assignedSlot?.parentElement;

        return frame ? frame.hasAttribute('inert') : null;
      }),
    );

    // One and Three are beside Two, out of view and inert. Four isn't
    // rendered.
    expect(assigned).toStrictEqual([true, false, true, null]);
    await expect(page.getByText('Four')).toBeHidden();
  },
);

test(
  'puts the other of two looping images on the next side',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" loop open>
          <div>One</div>
          <div>Two</div>
        </slab-lightbox>`,
    );

    const sides = await page
      .locator('slab-lightbox')
      .evaluate((host) =>
        [...host.children].map(
          (child) => child.assignedSlot?.parentElement?.style.cssText,
        ),
      );

    expect(sides[0]).toContain('--lightbox-offset: 0');
    expect(sides[1]).toContain('--lightbox-offset: 1');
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
    await expect(page.getByTestId('current')).not.toHaveAttribute('aria-label');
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
    const frame = page.getByTestId('current');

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
