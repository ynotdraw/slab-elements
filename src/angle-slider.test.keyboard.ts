import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'dispatches "input" and "change" events when stepped with the keyboard',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-angle-slider label="Label"></slab-angle-slider>`,
    );

    await page.getByRole('slider', { name: 'Label' }).focus();

    await expect(page.locator('slab-angle-slider')).toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );
  },
);

test(
  'turns by a step, by about 36 degrees, and to either end',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-angle-slider label="Label"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');
    const slider = page.getByRole('slider', { name: 'Label' });

    await slider.press('ArrowRight');
    await slider.press('ArrowUp');
    await expect(slider).toHaveValue('2');

    await slider.press('ArrowLeft');
    await slider.press('ArrowDown');
    await expect(slider).toHaveValue('0');

    await slider.press('PageUp');
    await expect(slider).toHaveValue('36');
    await expect(host).toHaveJSProperty('value', '36');

    await slider.press('PageDown');
    await expect(slider).toHaveValue('0');

    await slider.press('End');
    await expect(slider).toHaveValue('359');

    await slider.press('Home');
    await expect(slider).toHaveValue('0');

    // Home again changes nothing, so it dispatches nothing.
    await expect(host).not.toDispatchEvents(
      () => slider.press('Home'),
      [{ type: 'input' }],
    );

    // Keys it doesn't use are left alone.
    await expect(host).not.toDispatchEvents(
      () => slider.press('a'),
      [{ type: 'input' }],
    );
  },
);

test(
  'turns by its step, and pages by a whole number of steps',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-angle-slider label="Label" step="15"></slab-angle-slider>`,
    );

    const slider = page.getByRole('slider', { name: 'Label' });

    await slider.press('ArrowRight');
    await expect(slider).toHaveValue('15');

    // 36 is 2.4 steps, so it's 2.
    await slider.press('PageUp');
    await expect(slider).toHaveValue('45');

    await slider.press('End');
    await expect(slider).toHaveValue('345');

    await slider.press('ArrowRight');
    await expect(slider).toHaveValue('0');
  },
);

test(
  'goes around past either end',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div dir="rtl">
          <slab-angle-slider label="Label"></slab-angle-slider>
        </div>`,
    );

    const host = page.locator('slab-angle-slider');
    const slider = page.getByRole('slider', { name: 'Label' });

    // The dial isn't flipped right-to-left, so Left still turns it back.
    await expect(host).toDispatchEvents(
      () => slider.press('ArrowLeft'),
      [{ type: 'input' }, { type: 'change' }],
    );

    await expect(slider).toHaveValue('359');

    await slider.press('PageUp');
    await expect(slider).toHaveValue('35');

    await slider.press('PageDown');
    await expect(slider).toHaveValue('359');

    await slider.press('ArrowRight');
    await expect(host).toHaveJSProperty('value', '0');
  },
);

test(
  'cannot be stepped when disabled',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-angle-slider label="Label" disabled></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');

    // A disabled input can't be focused, so the key goes to the thumb.
    await expect(host).not.toDispatchEvents(
      () =>
        page.locator('[part~="thumb"]').evaluate((thumb) => {
          thumb.dispatchEvent(
            new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' }),
          );
        }),
      [{ type: 'input' }],
    );
  },
);

test(
  'shows a focus ring on its thumb while its input has visible focus',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-angle-slider label="Label"></slab-angle-slider>
          <button>After</button>`,
    );

    const thumb = page.locator('[part~="thumb"]');

    await page.keyboard.press('Tab');
    await expect(thumb).toHaveAttribute('part', 'thumb focus-visible');

    await page.keyboard.press('Tab');
    await expect(thumb).toHaveAttribute('part', 'thumb');
  },
);
