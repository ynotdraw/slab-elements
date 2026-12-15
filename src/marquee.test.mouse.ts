import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Marquee from './marquee.js';

test(
  'pauses while the pointer is over it',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee style="inline-size: 400px">
          <span>One</span>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');

    const playState = () =>
      host.evaluate(
        (element) =>
          element.shadowRoot
            ?.querySelector('[part~="track"]')
            ?.getAnimations()[0]?.playState,
      );

    await expect.poll(playState).toBe('running');

    // At its end, away from its button. Not what's slotted, which moves, and
    // so never stands still long enough for Playwright to hover it.
    const box = await host.boundingBox();

    await page.mouse.move(
      Number(box?.x) + Number(box?.width) - 10,
      Number(box?.y) + Number(box?.height) / 2,
    );

    await expect.poll(playState).toBe('paused');

    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(running)')),
      )
      .toBe(false);

    // Not stopped, only paused.
    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(stopped)')),
      )
      .toBe(false);

    await page.mouse.move(0, 300);

    await expect.poll(playState).toBe('running');
  },
);

test(
  'does not pause while the pointer is over its button',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee style="inline-size: 400px">
          <span>One</span>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');
    const button = host.getByRole('button', { name: 'Stop scrolling' });

    const playState = () =>
      host.evaluate(
        (element) =>
          element.shadowRoot
            ?.querySelector('[part~="track"]')
            ?.getAnimations()[0]?.playState,
      );

    await button.hover();

    await expect.poll(playState).toBe('running');

    await button.click();

    await expect.poll(playState).toBe('paused');

    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(stopped)')),
      )
      .toBe(true);

    await expect(
      host.getByRole('button', { name: 'Start scrolling' }),
    ).toBeFocused();

    await host.getByRole('button', { name: 'Start scrolling' }).click();

    await expect.poll(playState).toBe('running');
  },
);

test(
  'stays paused where it is while what was clicked in it has focus',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee style="inline-size: 400px">
            <div tabindex="0">One</div>
          </slab-marquee>
          <button type="button">After</button>`,
    );

    const host = page.locator('slab-marquee');

    const playState = () =>
      host.evaluate(
        (element) =>
          element.shadowRoot
            ?.querySelector('[part~="track"]')
            ?.getAnimations()[0]?.playState,
      );

    await expect.poll(playState).toBe('running');

    await host.evaluate((element: Marquee) => {
      element.stop();

      // Back to where it started, so what's clicked is in view. Stopped
      // wherever the loop had got to, it can be clipped by the Marquee's
      // edge, and a click there lands on its button.
      const animation = element.shadowRoot
        ?.querySelector('[part~="track"]')
        ?.getAnimations()[0];

      if (animation) {
        animation.currentTime = 0;
      }
    });

    // Not a button, which Safari doesn't focus when it's clicked.
    await page.getByText('One', { exact: true }).first().click();

    await host.evaluate((element: Marquee) => {
      element.start();
    });

    await page.mouse.move(0, 300);

    // Paused rather than taken back to where it started, so what was clicked
    // stays put.
    await expect.poll(playState).toBe('paused');

    await page.getByRole('button', { name: 'After' }).click();

    await expect.poll(playState).toBe('running');
  },
);

test('can click its copies', { tag: '@mouse' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-marquee style="inline-size: 400px">
        <button type="button" onclick="this.textContent = 'Clicked'">
          One
        </button>
      </slab-marquee>`,
  );

  const copy = page
    .locator('slab-marquee > [aria-hidden="true"] button')
    .first();

  await page.locator('slab-marquee').evaluate((element: Marquee) => {
    element.stop();
  });

  await copy.click();

  await expect(copy).toHaveText('Clicked');
});
