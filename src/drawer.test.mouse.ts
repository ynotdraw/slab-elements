import { html } from 'lit';
import { type Page, expect, test } from './playwright/test.js';

test(
  'closes through a `<form method="dialog">` with its submitter’s value',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-drawer label="Label" open>
          <form method="dialog">
            <button value="cancel">Cancel</button>
            <button value="confirm">Confirm</button>
          </form>
        </slab-drawer>`,
    );

    const host = page.locator('slab-drawer');

    await expect(host).toDispatchEvents(async () => {
      await page.getByRole('button', { name: 'Confirm' }).click();
    }, [{ type: 'close', bubbles: false, cancelable: false, composed: false }]);

    await expect(page.getByTestId('dialog')).toBeHidden();
    await expect(host).toHaveJSProperty('open', false);
    await expect(host).toHaveJSProperty('returnValue', 'confirm');
  },
);

test(
  'leaves the rest of the page interactive and stays open',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<input aria-label="Outside" />

          <slab-drawer label="Label" open>Content</slab-drawer>`,
    );

    // Clickable, where a modal dialog would have made it inert. An input rather
    // than a button because Safari doesn't focus a button when it's clicked.
    await page.getByRole('textbox', { name: 'Outside' }).click();

    await expect(page.getByRole('textbox', { name: 'Outside' })).toBeFocused();
    await expect(page.getByTestId('dialog')).toBeVisible();
  },
);

test(
  'closes when clicked outside with `closedby="any"`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button>Outside</button>

          <slab-drawer closedby="any" label="Label" open>
            Content
          </slab-drawer>`,
    );

    const isSupported = await page.evaluate(() => {
      return 'closedBy' in HTMLDialogElement.prototype;
    });

    // Light dismiss is the platform's, so a browser without `closedby` has
    // nothing to test.
    test.skip(!isSupported, 'The browser doesn’t support `closedby`.');

    await page.getByRole('button', { name: 'Outside' }).click();

    await expect(page.getByTestId('dialog')).toBeHidden();
    await expect(page.locator('slab-drawer')).toHaveJSProperty('open', false);
  },
);

// Swipes with the mouse from the middle of the viewport, 10 milliseconds a
// step. Without `isFlicked`, it's held still before it's let go of.
async function swipe(
  page: Page,
  {
    x = 0,
    y = 0,
    isFlicked = false,
  }: { x?: number; y?: number; isFlicked?: boolean },
) {
  const steps = 4;

  await page.mouse.move(400, 300);
  await page.mouse.down();

  for (let step = 1; step <= steps; step++) {
    await page.mouse.move(400 + (x * step) / steps, 300 + (y * step) / steps);
    await page.clock.runFor(10);
  }

  if (!isFlicked) {
    await page.clock.runFor(200);
  }

  await page.mouse.up();
}

function translateOf(page: Page) {
  return page
    .getByTestId('dialog')
    .evaluate((dialog) => getComputedStyle(dialog).translate);
}

function offsetOf(page: Page) {
  return page
    .getByTestId('dialog')
    .evaluate((dialog) =>
      getComputedStyle(dialog).getPropertyValue('--drawer-offset'),
    );
}

test(
  'closes when it’s swiped far enough with `swipe-direction`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await page.setViewportSize({ height: 600, width: 800 });
    await page.clock.install({ time: 0 });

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

          <slab-drawer label="Label" open swipe-direction="down">
            Content
          </slab-drawer>`,
    );

    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-drawer');

    await expect(host).toDispatchEvents(async () => {
      await swipe(page, { y: 120 });
    }, [
      { type: 'cancel', bubbles: false, cancelable: true, composed: false },
      { type: 'close', bubbles: false, cancelable: false, composed: false },
    ]);

    await expect(page.getByTestId('dialog')).toBeHidden();
    await expect(host).toHaveJSProperty('open', false);
  },
);

test(
  'goes back when it’s not swiped far enough',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await page.setViewportSize({ height: 600, width: 800 });
    await page.clock.install({ time: 0 });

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

          <slab-drawer label="Label" open swipe-direction="down">
            Content
          </slab-drawer>`,
    );

    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-drawer');

    await page.mouse.move(400, 300);
    await page.mouse.down();

    // Not far enough yet to be a swipe.
    await page.mouse.move(400, 304);
    expect(await translateOf(page)).toBe('none');

    await page.mouse.move(400, 360);

    // Follows the pointer while it's swiped.
    expect(await translateOf(page)).toBe('0px 60px');
    await expect(host).toHaveJSProperty('open', true);

    expect(await host.evaluate((host) => host.matches(':state(swiping)'))).toBe(
      true,
    );

    // Not past its open edge.
    await page.mouse.move(400, 100);
    expect(await translateOf(page)).toBe('0px');

    await page.mouse.move(400, 360);
    await page.clock.runFor(200);
    await page.mouse.up();

    expect(await translateOf(page)).toBe('none');

    expect(await host.evaluate((host) => host.matches(':state(swiping)'))).toBe(
      false,
    );

    await expect(page.getByTestId('dialog')).toBeVisible();
  },
);

test(
  'closes when it’s flicked a short way',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await page.setViewportSize({ height: 600, width: 800 });
    await page.clock.install({ time: 0 });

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

          <slab-drawer label="Label" open swipe-direction="down">
            Content
          </slab-drawer>`,
    );

    await page.clock.pauseAt(60_000);

    await swipe(page, { isFlicked: true, y: 40 });

    await expect(page.getByTestId('dialog')).toBeHidden();
  },
);

test(
  'stays open when it’s swiped closed and “cancel” is canceled',
  { tag: '@mouse' },
  async ({ addEventListener, render, page }) => {
    await page.setViewportSize({ height: 600, width: 800 });
    await page.clock.install({ time: 0 });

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

          <slab-drawer label="Label" open swipe-direction="down">
            Content
          </slab-drawer>`,
    );

    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-drawer');

    await addEventListener(host, 'cancel', { preventDefault: true });
    await swipe(page, { y: 160 });

    await expect(page.getByTestId('dialog')).toBeVisible();
    await expect(host).toHaveJSProperty('open', true);
    expect(await translateOf(page)).toBe('none');
  },
);

test(
  'says how far it’s swiped with `--drawer-offset`',
  { tag: '@mouse' },
  async ({ addEventListener, callMethod, render, page }) => {
    await page.setViewportSize({ height: 600, width: 800 });
    await page.clock.install({ time: 0 });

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

          <slab-drawer label="Label" open swipe-direction="down">
            <input aria-label="File" type="file" />
          </slab-drawer>`,
    );

    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-drawer');

    expect(await offsetOf(page)).toBe('0px');

    await page.mouse.move(400, 300);
    await page.mouse.down();
    await page.mouse.move(400, 340);

    expect(await offsetOf(page)).toBe('40px');

    await page.clock.runFor(200);
    await page.mouse.up();

    // Not far enough to close it, so it went back.
    expect(await offsetOf(page)).toBe('0px');

    await addEventListener(host, 'cancel', { preventDefault: true });
    await swipe(page, { y: 160 });

    // Kept open, it goes back, and an animation can still start from where it
    // was let go of.
    expect(await translateOf(page)).toBe('none');
    expect(await offsetOf(page)).toBe('160px');

    // Not a "cancel" of its own.
    await page.getByLabel('File').dispatchEvent('cancel', { bubbles: true });
    expect(await offsetOf(page)).toBe('160px');

    // Asked to close another way, it closes from where it is.
    await callMethod(host, 'requestClose');
    expect(await offsetOf(page)).toBe('0px');

    await swipe(page, { y: 160 });
    expect(await offsetOf(page)).toBe('160px');

    await callMethod(host, 'close');
    await expect(page.getByTestId('dialog')).toBeHidden();
    await expect.poll(() => offsetOf(page)).toBe('');
  },
);

test(
  'can’t be swiped closed with `closedby="none"`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await page.setViewportSize({ height: 600, width: 800 });
    await page.clock.install({ time: 0 });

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
            closedby="none"
            label="Label"
            open
            swipe-direction="down"
          >
            Content
          </slab-drawer>`,
    );

    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-drawer');

    await expect(host).not.toDispatchEvents(async () => {
      await swipe(page, { y: 160 });
    }, [{ type: 'cancel', bubbles: false, cancelable: true, composed: false }]);

    await expect(page.getByTestId('dialog')).toBeVisible();
    expect(await translateOf(page)).toBe('none');
  },
);

test(
  'moves between snap points when it’s swiped',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await page.setViewportSize({ height: 600, width: 800 });
    await page.clock.install({ time: 0 });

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
            open
            snap-points="200px 1"
            swipe-direction="down"
          >
            Content
          </slab-drawer>`,
    );

    await page.clock.pauseAt(60_000);

    const host = page.locator('slab-drawer');

    // At the first, with 200 of its 400 pixels showing.
    await expect(host).toHaveJSProperty('snapPoint', '200px');
    expect(await translateOf(page)).toBe('0px 200px');

    // To the nearest, which is all the way open.
    await expect(host).toDispatchEvents(async () => {
      await page.mouse.move(400, 500);
      await page.mouse.down();

      for (const y of [450, 400, 350, 300]) {
        await page.mouse.move(400, y);
        await page.clock.runFor(10);
      }

      await page.clock.runFor(200);
      await page.mouse.up();
    }, [
      {
        type: 'snappointchange',
        bubbles: true,
        cancelable: false,
        composed: true,
      },
    ]);

    await expect(host).toHaveJSProperty('snapPoint', '1');
    expect(await translateOf(page)).toBe('none');

    // Flicked down from all the way open, on to the first rather than closed.
    await swipe(page, { isFlicked: true, y: 40 });

    await expect(host).toHaveJSProperty('snapPoint', '200px');
    expect(await translateOf(page)).toBe('0px 200px');

    // Flicked up, on to the next.
    await page.mouse.move(400, 500);
    await page.mouse.down();

    for (const y of [490, 480, 470, 460]) {
      await page.mouse.move(400, y);
      await page.clock.runFor(10);
    }

    await page.mouse.up();

    await expect(host).toHaveJSProperty('snapPoint', '1');

    // Back to the first, and a little past it, which isn't far enough to
    // close it.
    await host.evaluate((host: HTMLElement & { snapPoint?: string }) => {
      host.snapPoint = '200px';
    });

    await page.mouse.move(400, 500);
    await page.mouse.down();

    for (const y of [510, 520, 530, 540]) {
      await page.mouse.move(400, y);
      await page.clock.runFor(10);
    }

    await page.clock.runFor(200);
    await page.mouse.up();

    await expect(host).toHaveJSProperty('snapPoint', '200px');
    await expect(page.getByTestId('dialog')).toBeVisible();

    // Well short of the first, which closes it.
    await page.mouse.move(400, 500);
    await page.mouse.down();
    await page.mouse.move(400, 520);
    await page.mouse.move(400, 580);
    await page.clock.runFor(200);
    await page.mouse.up();

    await expect(page.getByTestId('dialog')).toBeHidden();

    // Back at `snap-point` when it opens again, which is the first.
    await host.evaluate((host: HTMLElement & { show(): void }) => {
      host.show();
    });

    await expect(host).toHaveJSProperty('snapPoint', '200px');
  },
);

for (const { direction, x, y, translate } of [
  { direction: 'up', x: 0, y: -60, translate: '0px -60px' },
  { direction: 'left', x: -60, y: 0, translate: '-60px' },
  { direction: 'right', x: 60, y: 0, translate: '60px' },
]) {
  test(
    `can be swiped ${direction}`,
    { tag: '@mouse' },
    async ({ render, page }) => {
      await page.setViewportSize({ height: 600, width: 800 });

      await render(
        ({ direction }) =>
          html`<style>
              slab-drawer::part(dialog) {
                block-size: 300px;
                border: 0;
                box-sizing: border-box;
                inline-size: 300px;
                inset: 150px auto auto 250px;
                margin: 0;
                padding: 0;
                position: fixed;
              }
            </style>

            <slab-drawer
              label="Label"
              open
              swipe-direction=${direction as 'up'}
            >
              Content
            </slab-drawer>`,
        { direction },
      );

      await page.mouse.move(400, 300);
      await page.mouse.down();
      await page.mouse.move(400 + x / 2, 300 + y / 2);
      await page.mouse.move(400 + x, 300 + y);

      expect(await translateOf(page)).toBe(translate);

      // Not the other way.
      await page.mouse.move(400 - x, 300 - y);

      expect(await translateOf(page)).toBe('0px');

      await page.mouse.up();
    },
  );
}

test(
  'doesn’t swipe from a form field, across, or with another button',
  { tag: '@mouse' },
  async ({ render, page }) => {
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

            input {
              display: block;
              margin-block-start: 200px;
            }
          </style>

          <slab-drawer label="Label" open swipe-direction="down">
            <input aria-label="Field" />
          </slab-drawer>`,
    );

    const field = page.getByRole('textbox', { name: 'Field' });
    const box = await field.boundingBox();

    // From a form field.
    await page.mouse.move((box?.x ?? 0) + 5, (box?.y ?? 0) + 5);
    await page.mouse.down();
    await page.mouse.move((box?.x ?? 0) + 5, (box?.y ?? 0) + 85);

    expect(await translateOf(page)).toBe('none');

    await page.mouse.up();

    // Across.
    await page.mouse.move(400, 250);
    await page.mouse.down();
    await page.mouse.move(460, 260);
    await page.mouse.move(460, 300);

    expect(await translateOf(page)).toBe('none');

    await page.mouse.up();

    // With another button.
    await page.mouse.move(400, 250);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(400, 300);

    expect(await translateOf(page)).toBe('none');

    await page.mouse.up({ button: 'right' });
  },
);

test(
  'ignores the click a swipe ends with',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await page.setViewportSize({ height: 600, width: 800 });
    await page.clock.install({ time: 0 });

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
              block-size: 300px;
              inline-size: 100%;
            }
          </style>

          <slab-drawer label="Label" open swipe-direction="down">
            <button id="button">Button</button>
          </slab-drawer>`,
    );

    await page.clock.pauseAt(60_000);

    const button = page.getByRole('button', { name: 'Button' });

    await expect(button).not.toDispatchEvents(async () => {
      await swipe(page, { y: 40 });
    }, [{ type: 'click', bubbles: true, cancelable: true, composed: true }]);

    // But not the next.
    await expect(button).toDispatchEvents(async () => {
      await button.click();
    }, [
      {
        type: 'click',
        bubbles: true,
        cancelable: true,
        composed: true,
        defaultPrevented: false,
        target: 'button',
      },
    ]);
  },
);

test(
  'goes back when the browser takes the pointer over',
  { tag: '@mouse' },
  async ({ render, page }) => {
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

          <slab-drawer label="Label" open swipe-direction="down">
            Content
          </slab-drawer>`,
    );

    const dialog = page.getByTestId('dialog');

    await page.mouse.move(400, 300);
    await page.mouse.down();
    await page.mouse.move(400, 360);

    expect(await translateOf(page)).toBe('0px 60px');

    await dialog.evaluate((dialog) => {
      dialog.dispatchEvent(new PointerEvent('pointercancel'));
    });

    expect(await translateOf(page)).toBe('none');

    await page.mouse.up();

    // Before it's a swipe, too.
    await page.mouse.move(400, 300);
    await page.mouse.down();

    await dialog.evaluate((dialog) => {
      dialog.dispatchEvent(new PointerEvent('pointercancel'));
    });

    await page.mouse.move(400, 360);

    expect(await translateOf(page)).toBe('none');

    await page.mouse.up();

    // And when it loses the pointer's capture some other way.
    await page.mouse.move(400, 300);
    await page.mouse.down();
    await page.mouse.move(400, 360);

    await dialog.evaluate((dialog) => {
      dialog.dispatchEvent(new PointerEvent('lostpointercapture'));
    });

    expect(await translateOf(page)).toBe('none');

    await page.mouse.up();

    // But not when something in it loses a capture of its own, as what a touch
    // presses does when the drawer takes the touch's pointer over.
    await page.mouse.move(400, 300);
    await page.mouse.down();
    await page.mouse.move(400, 360);

    await dialog.evaluate((dialog) => {
      dialog.firstElementChild?.dispatchEvent(
        new PointerEvent('lostpointercapture', { bubbles: true }),
      );
    });

    expect(await translateOf(page)).toBe('0px 60px');

    await page.mouse.up();
  },
);
