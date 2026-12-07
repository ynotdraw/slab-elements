import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'dispatches "input" and "change" events when stepped with the keyboard',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-wheel
          label="Label"
          value="#ff0000"
        ></slab-color-wheel>`,
    );

    await page.getByRole('slider', { name: 'Label' }).focus();

    await expect(page.locator('slab-color-wheel')).toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

  },
);

test(
  'steps the hue of a gray without changing its value',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-wheel
          label="Label"
          value="#808080"
        ></slab-color-wheel>`,
    );

    const host = page.locator('slab-color-wheel');
    const slider = page.getByRole('slider', { name: 'Label' });

    // The thumb moves, so it's a change, though a gray has no hue to show it.
    await expect(host).toDispatchEvents(
      () => slider.press('PageUp'),
      [{ type: 'input' }, { type: 'change' }],
    );

    await expect(slider).toHaveValue('36');
    await expect(host).toHaveJSProperty('hue', 36);
    await expect(host).toHaveJSProperty('value', '#808080');
  },
);

test(
  'turns by a degree, by 36, and to either end',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-wheel
          label="Label"
          value="#ff0000"
        ></slab-color-wheel>`,
    );

    const host = page.locator('slab-color-wheel');
    const slider = page.getByRole('slider', { name: 'Label' });

    await slider.press('ArrowRight');
    await slider.press('ArrowUp');
    await expect(slider).toHaveValue('2');

    await slider.press('ArrowLeft');
    await slider.press('ArrowDown');
    await expect(slider).toHaveValue('0');

    await slider.press('PageUp');
    await expect(slider).toHaveValue('36');
    await expect(host).toHaveJSProperty('value', '#ff9900');

    await slider.press('PageDown');
    await expect(slider).toHaveValue('0');

    await slider.press('End');
    await expect(slider).toHaveValue('359');

    await slider.press('Home');
    await expect(slider).toHaveValue('0');

    // Keys it doesn't use are left alone.
    await expect(host).not.toDispatchEvents(
      () => slider.press('a'),
      [{ type: 'input' }],
    );
  },
);

test(
  'goes around past either end',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div dir="rtl">
          <slab-color-wheel label="Label" value="#ff0000"></slab-color-wheel>
        </div>`,
    );

    const host = page.locator('slab-color-wheel');
    const slider = page.getByRole('slider', { name: 'Label' });

    // The wheel isn't flipped right-to-left, so Left still turns it back.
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
    await expect(slider).toHaveValue('0');
    await expect(host).toHaveJSProperty('value', '#ff0000');
  },
);

test(
  'cannot be stepped when disabled',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-wheel
          label="Label"
          value="#ff0000"
          disabled
        ></slab-color-wheel>`,
    );

    const host = page.locator('slab-color-wheel');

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
        html`<slab-color-wheel label="Label"></slab-color-wheel>
          <button>After</button>`,
    );

    const thumb = page.locator('[part~="thumb"]');

    await page.keyboard.press('Tab');
    await expect(thumb).toHaveAttribute('part', 'thumb focus-visible');

    await page.keyboard.press('Tab');
    await expect(thumb).toHaveAttribute('part', 'thumb');
  },
);
