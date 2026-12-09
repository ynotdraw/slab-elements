import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'goes back to where it started while something in it has focus from the keyboard',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button type="button">Before</button>
          <slab-marquee style="inline-size: 400px">
            <button type="button">One</button>
            <button style="margin-inline-start: 600px" type="button">
              Two
            </button>
          </slab-marquee>
          <button type="button">After</button>`,
    );

    const host = page.locator('slab-marquee');

    const animations = () =>
      host.evaluate((element) =>
        element.shadowRoot
          ?.querySelector('[part~="track"]')
          ?.getAnimations()
          .map(({ playState }) => playState),
      );

    await expect.poll(animations).toStrictEqual(['running']);

    await page.getByRole('button', { name: 'Before' }).focus();
    await page.keyboard.press('Tab');

    // Its own button, which doesn't pause it.
    await expect(
      host.getByRole('button', { name: 'Stop scrolling' }),
    ).toBeFocused();

    await expect.poll(animations).toStrictEqual(['running']);

    await page.keyboard.press('Tab');

    await expect(page.getByRole('button', { name: 'One' })).toBeFocused();
    await expect.poll(animations).toStrictEqual([]);

    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(running)')),
      )
      .toBe(false);

    // Scrolled into view, from where it started.
    await page.keyboard.press('Tab');

    await expect(page.getByRole('button', { name: 'Two' })).toBeFocused();
    await expect(page.getByRole('button', { name: 'Two' })).toBeInViewport();
    await expect.poll(animations).toStrictEqual([]);

    // Past its copies, which aren't in the tab sequence.
    await page.keyboard.press('Tab');

    await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
    await expect.poll(animations).toStrictEqual(['running']);

    await expect
      .poll(() =>
        host.evaluate(
          (element) =>
            element.shadowRoot?.querySelector('[part~="viewport"]')?.scrollLeft,
        ),
      )
      .toBe(0);
  },
);

test(
  'stays where it started while focused from the keyboard, even when resized',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee style="inline-size: 400px">
          <button type="button">One</button>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');

    const animations = () =>
      host.evaluate(
        (element) =>
          element.shadowRoot?.querySelector('[part~="track"]')?.getAnimations()
            .length,
      );

    await host.getByRole('button', { name: 'Stop scrolling' }).focus();
    await page.keyboard.press('Tab');

    await expect.poll(animations).toBe(0);

    await host.evaluate((element) => {
      element.style.inlineSize = '300px';
    });

    await page.waitForFunction(
      () =>
        document
          .querySelector('slab-marquee')
          ?.shadowRoot?.querySelector('[part~="viewport"]')?.clientWidth !==
        undefined,
    );

    await expect.poll(animations).toBe(0);
  },
);

test(
  'stops and starts with Enter and Space on its button',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee style="inline-size: 400px">
          <span>One</span>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');

    await host.getByRole('button').focus();
    await page.keyboard.press('Enter');

    await expect(host.getByRole('button')).toHaveAccessibleName(
      'Start scrolling',
    );

    await page.keyboard.press('Space');

    await expect(host.getByRole('button')).toHaveAccessibleName(
      'Stop scrolling',
    );
  },
);
