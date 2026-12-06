import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Drawer from './drawer.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(() => html`<slab-drawer label="Label"></slab-drawer>`);

  await expect(page.locator('slab-drawer')).toBeInTheCustomElementRegistry(
    'slab-drawer',
  );
});

test(
  'opens without being modal when `open` is set',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-drawer label="Label" open>Content</slab-drawer>`,
    );

    await expect(page.getByTestId('dialog')).toBeVisible();

    // `:modal` only matches a dialog opened with `showModal()`.
    await expect(page.locator('[data-test="dialog"]:modal')).toHaveCount(0);
  },
);

test(
  'opens as a modal when `open` is set with `modal`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-drawer label="Label" modal open>Content</slab-drawer>`,
    );

    await expect(page.locator('[data-test="dialog"]:modal')).toBeVisible();
  },
);

test(
  'opens as a modal when `showModal()` is called',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(() => html`<slab-drawer label="Label">Content</slab-drawer>`);

    const host = page.locator('slab-drawer');

    await callMethod(host, 'showModal');

    await expect(page.locator('[data-test="dialog"]:modal')).toBeVisible();

    await callMethod(host, 'close');
    await expect(page.getByTestId('dialog')).toBeHidden();

    // Back to its default once it has closed.
    await host.evaluate((element: HTMLElement) => {
      element.setAttribute('open', '');
    });

    await expect(page.getByTestId('dialog')).toBeVisible();
    await expect(page.locator('[data-test="dialog"]:modal')).toHaveCount(0);
  },
);

test(
  'is closed by default',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-drawer label="Label">Content</slab-drawer>`);

    await expect(page.getByTestId('dialog')).toBeHidden();
  },
);

test(
  'opens when `show()` is called and closes when `close()` is called',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(() => html`<slab-drawer label="Label">Content</slab-drawer>`);

    const host = page.locator('slab-drawer');

    await callMethod(host, 'show');

    await expect(page.getByTestId('dialog')).toBeVisible();
    await expect(host).toHaveAttribute('open');

    await expect(host).toDispatchEvents(async () => {
      await host.evaluate<void, void, Drawer>((element) => {
        element.close('confirm');
      });
    }, [{ type: 'close', bubbles: false, cancelable: false, composed: false }]);

    await expect(page.getByTestId('dialog')).toBeHidden();
    await expect(host).toHaveJSProperty('open', false);
    await expect(host).toHaveJSProperty('returnValue', 'confirm');
  },
);

test(
  'passes `closedby="closerequest"` to its dialog by default',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => html`<slab-drawer label="Label"></slab-drawer>`);

    await expect(page.locator('slab-drawer')).toHaveAttribute(
      'closedby',
      'closerequest',
    );

    await expect(page.getByTestId('dialog')).toHaveAttribute(
      'closedby',
      'closerequest',
    );
  },
);

test(
  "matches `:state(open)` while it's open",
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-drawer label="Label" open>Content</slab-drawer>`,
    );

    const host = page.locator('slab-drawer');

    await expect
      .poll(() => host.evaluate((element) => element.matches(':state(open)')))
      .toBe(true);

    await setProperty(host, 'open', false);

    await expect
      .poll(() => host.evaluate((element) => element.matches(':state(open)')))
      .toBe(false);
  },
);

test(
  'rests at snap points of every kind',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute, setProperty }) => {
    await page.setViewportSize({ height: 600, width: 800 });

    await render(
      () =>
        html`<style>
            :root {
              font-size: 16px;
            }

            slab-drawer::part(dialog) {
              block-size: 400px;
              border: 0;
              box-sizing: border-box;
              inline-size: 100%;
              inset: auto 0 0;
              margin: 0;
              max-block-size: none;
              max-inline-size: none;
              padding: 0;
              position: fixed;
            }
          </style>

          <slab-drawer
            label="Label"
            open
            snap-points="0.5 148px 10rem 25% 200 1 nonsense"
            swipe-direction="down"
          >
            Content
          </slab-drawer>`,
    );

    const host = page.locator('slab-drawer');
    const dialog = page.getByTestId('dialog');

    function translate() {
      return dialog.evaluate((dialog) => getComputedStyle(dialog).translate);
    }

    // The first, with half the viewport's 600 pixels showing.
    await expect(host).toHaveJSProperty('snapPoint', '0.5');
    expect(await translate()).toBe('0px 100px');

    for (const [snapPoint, translated] of [
      ['148px', '0px 252px'],
      ['10rem', '0px 240px'],
      ['25%', '0px 250px'],
      ['200', '0px 200px'],
      ['1', 'none'],
    ] as const) {
      await setProperty(host, 'snapPoint', snapPoint);
      await expect(host).toHaveJSProperty('snapPoint', snapPoint);
      expect(await translate()).toBe(translated);
    }

    // One that isn't a snap point is the first.
    await setProperty(host, 'snapPoint', 'nonsense');
    await expect(host).toHaveJSProperty('snapPoint', '0.5');
    expect(await translate()).toBe('0px 100px');

    // Kept as the viewport and the drawer change size.
    await page.setViewportSize({ height: 500, width: 800 });
    await expect.poll(translate).toBe('0px 150px');

    await page.addStyleTag({
      content: 'html slab-drawer::part(dialog) { block-size: 300px; }',
    });

    await expect.poll(translate).toBe('0px 50px');

    // Nothing without `swipe-direction`, which says which edge they're from.
    await setAttribute(host, 'swipe-direction', '');

    await host.evaluate((host) => {
      host.removeAttribute('swipe-direction');
    });

    await expect(host).toHaveJSProperty('snapPoint', undefined);
    await expect.poll(translate).toBe('none');
  },
);

test(
  'opens at `snap-point`, and goes back to it when it closes',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page, setAttribute, setProperty }) => {
    await page.setViewportSize({ height: 600, width: 800 });

    await render(
      () =>
        html`<style>
            slab-drawer::part(dialog) {
              block-size: 400px;
              border: 0;
              box-sizing: border-box;
              inline-size: 100%;
              inset: auto 0 0;
              margin: 0;
              max-block-size: none;
              max-inline-size: none;
              padding: 0;
              position: fixed;
            }
          </style>

          <slab-drawer
            label="Label"
            snap-point="1"
            snap-points="0.5 1"
            swipe-direction="down"
          >
            Content
          </slab-drawer>`,
    );

    const host = page.locator('slab-drawer');
    const dialog = page.getByTestId('dialog');

    await expect(host).toHaveJSProperty('snapPoint', '1');

    await callMethod(host, 'show');
    await expect(host).toHaveJSProperty('snapPoint', '1');

    await setProperty(host, 'snapPoint', '0.5');

    expect(
      await dialog.evaluate((dialog) => getComputedStyle(dialog).translate),
    ).toBe('0px 100px');

    // A change to `snap-point` while it's open waits for it to open again.
    await setAttribute(host, 'snap-point', '0.5');
    await setProperty(host, 'snapPoint', '1');
    await expect(host).toHaveJSProperty('snapPoint', '1');

    await callMethod(host, 'close');
    await expect(host).toHaveJSProperty('open', false);
    await expect(host).toHaveJSProperty('snapPoint', '0.5');

    // Set before it opens, it opens there.
    await setProperty(host, 'snapPoint', '1');
    await callMethod(host, 'show');
    await expect(host).toHaveJSProperty('snapPoint', '1');
  },
);

test(
  'focuses itself when what would be focused as it opens is past the viewport’s edge',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await page.setViewportSize({ height: 600, width: 800 });

    await render(
      () =>
        html`<style>
            slab-drawer::part(dialog) {
              block-size: 400px;
              border: 0;
              box-sizing: border-box;
              inline-size: 100%;
              inset: auto 0 0;
              margin: 0;
              max-block-size: none;
              max-inline-size: none;
              padding: 0;
              position: fixed;
            }

            button {
              display: block;
              margin-block-start: 300px;
            }
          </style>

          <slab-drawer
            label="Label"
            snap-points="100px 1"
            swipe-direction="down"
          >
            <button>Button</button>
          </slab-drawer>`,
    );

    const host = page.locator('slab-drawer');

    await callMethod(host, 'show');

    // Still peeking, rather than opened all the way to show the button.
    await expect(page.getByTestId('dialog')).toBeFocused();
    await expect(host).toHaveJSProperty('snapPoint', '100px');

    // Tab moves on to it, which opens it all the way.
    await page.keyboard.press('Tab');

    await expect(page.getByRole('button', { name: 'Button' })).toBeFocused();
    await expect(host).toHaveJSProperty('snapPoint', '1');
  },
);

test(
  'stops listening when it’s removed',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-drawer
          label="Label"
          open
          snap-points="0.5 1"
          swipe-direction="down"
        >
          Content
        </slab-drawer>`,
    );

    await page.locator('slab-drawer').evaluate((host) => {
      host.remove();
    });

    await page.setViewportSize({ height: 500, width: 700 });

    await expect(page.locator('slab-drawer')).toHaveCount(0);
  },
);
