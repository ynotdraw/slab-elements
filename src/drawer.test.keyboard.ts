import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('closes on Escape', { tag: '@keyboard' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-drawer label="Label" open>
        <button>Button</button>
      </slab-drawer>`,
  );

  const host = page.locator('slab-drawer');

  await expect(host).toDispatchEvents(async () => {
    await page.keyboard.press('Escape');
  }, [
    { type: 'cancel', bubbles: false, cancelable: true, composed: false },
    { type: 'close', bubbles: false, cancelable: false, composed: false },
  ]);

  await expect(page.getByTestId('dialog')).toBeHidden();
  await expect(host).toHaveJSProperty('open', false);
  await expect(host).not.toHaveAttribute('open');
});

test(
  'stays open on Escape when "cancel" is canceled',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-drawer label="Label" open>
          <button>Button</button>
        </slab-drawer>`,
    );

    const host = page.locator('slab-drawer');

    await host.evaluate((element) => {
      element.addEventListener('cancel', (event) => {
        event.preventDefault();
      });
    });

    await page.keyboard.press('Escape');

    await expect(page.getByTestId('dialog')).toBeVisible();
    await expect(host).toHaveJSProperty('open', true);
  },
);

test(
  'stays open on Escape with `closedby="none"`',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-drawer closedby="none" label="Label" open>
          <button>Button</button>
        </slab-drawer>`,
    );

    await page.keyboard.press('Escape');

    await expect(page.getByTestId('dialog')).toBeVisible();
    await expect(page.locator('slab-drawer')).toHaveJSProperty('open', true);
  },
);

test(
  'focuses the first focusable element in it when opened',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button>Outside</button>

          <slab-drawer label="Label" open>
            <button>Inside</button>
          </slab-drawer>`,
    );

    await expect(page.getByRole('button', { name: 'Inside' })).toBeFocused();
  },
);

test(
  'returns focus to where it was when closed',
  { tag: '@keyboard' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<button>Outside</button>

          <slab-drawer label="Label">
            <button>Inside</button>
          </slab-drawer>`,
    );

    await page.getByRole('button', { name: 'Outside' }).focus();
    await callMethod(page.locator('slab-drawer'), 'show');
    await expect(page.getByRole('button', { name: 'Inside' })).toBeFocused();

    await page.keyboard.press('Escape');

    await expect(page.getByRole('button', { name: 'Outside' })).toBeFocused();
  },
);

test('lets focus leave it', { tag: '@keyboard' }, async ({ render, page }) => {
  // Inputs rather than buttons because Safari only tabs to buttons when the
  // system says to.
  await render(
    () =>
      html`<slab-drawer label="Label" open>
          <input aria-label="Inside" />
        </slab-drawer>

        <input aria-label="Outside" />`,
  );

  await expect(page.getByRole('textbox', { name: 'Inside' })).toBeFocused();

  // A modal dialog would keep focus in it. This one doesn't.
  await page.keyboard.press('Tab');

  await expect(page.getByRole('textbox', { name: 'Outside' })).toBeFocused();
  await expect(page.getByTestId('dialog')).toBeVisible();
});

test(
  'opens all the way when focus moves past the viewport’s edge',
  { tag: '@keyboard' },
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

            #below {
              display: block;
              margin-block-start: 300px;
            }
          </style>

          <slab-drawer
            label="Label"
            open
            snap-points="100px 1"
            swipe-direction="down"
          >
            <button>Above</button>
            <button id="below">Below</button>
          </slab-drawer>`,
    );

    const host = page.locator('slab-drawer');

    await expect(page.getByRole('button', { name: 'Above' })).toBeFocused();
    await expect(host).toHaveJSProperty('snapPoint', '100px');

    await expect(host).toDispatchEvents(async () => {
      await page.keyboard.press('Tab');
    }, [
      {
        type: 'snappointchange',
        bubbles: true,
        cancelable: false,
        composed: true,
        defaultPrevented: false,
        target: '',
      },
    ]);

    await expect(host).toHaveJSProperty('snapPoint', '1');

    expect(
      await page
        .getByTestId('dialog')
        .evaluate((dialog) => getComputedStyle(dialog).translate),
    ).toBe('none');

    // Already there, so it stays.
    await page.keyboard.press('Shift+Tab');
    await expect(host).toHaveJSProperty('snapPoint', '1');
  },
);

for (const direction of ['up', 'left', 'right']) {
  test(
    `opens all the way when focus moves past the viewport’s edge, swiped ${direction}`,
    { tag: '@keyboard' },
    async ({ render, page }) => {
      await page.setViewportSize({ height: 600, width: 800 });

      await render(
        (direction) =>
          html`<style>
              slab-drawer::part(dialog) {
                block-size: 100%;
                border: 0;
                box-sizing: border-box;
                display: flex;
                inline-size: 400px;
                margin: 0;
                max-block-size: none;
                padding: 0;
                position: fixed;
              }

              slab-drawer[swipe-direction='up']::part(dialog) {
                block-size: 400px;
                inline-size: 100%;
                inset: 0 0 auto;
              }

              slab-drawer[swipe-direction='left']::part(dialog) {
                inset: 0 auto 0 0;
              }

              slab-drawer[swipe-direction='right']::part(dialog) {
                inset: 0 0 0 auto;
                justify-content: flex-end;
              }
            </style>

            <slab-drawer
              label="Label"
              hide-label
              open
              snap-points="100px 1"
              swipe-direction=${direction as 'up'}
            >
              <button>Button</button>
            </slab-drawer>`,
        direction,
      );

      const host = page.locator('slab-drawer');

      await expect(page.getByTestId('dialog')).toBeFocused();
      await expect(host).toHaveJSProperty('snapPoint', '100px');

      await page.keyboard.press('Tab');

      await expect(page.getByRole('button', { name: 'Button' })).toBeFocused();
      await expect(host).toHaveJSProperty('snapPoint', '1');
    },
  );
}
