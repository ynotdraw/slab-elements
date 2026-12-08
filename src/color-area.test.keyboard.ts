import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'dispatches "input" and "change" events when stepped with the keyboard',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-area label="Label" value="#ff8080"></slab-color-area>`,
    );

    await page.getByRole('slider', { name: 'Label', exact: true }).focus();

    await expect(page.locator('slab-color-area')).toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    // At either end, there's nowhere to step to.
    await page.keyboard.press('Home');

    await expect(page.locator('slab-color-area')).not.toDispatchEvents(
      () => page.keyboard.press('ArrowLeft'),
      [{ type: 'input' }],
    );

    // Black has no saturation to show, but the thumb moves, so it's a change.
    await page.keyboard.press('ArrowUp');

    for (let index = 0; index < 11; index++) {
      await page.keyboard.press('PageDown');
    }

    await expect(page.locator('slab-color-area')).toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [{ type: 'input' }, { type: 'change' }],
    );

    await expect(page.locator('slab-color-area')).toHaveJSProperty(
      'value',
      '#000000',
    );
  },
);

test(
  'steps saturation with Left and Right and brightness with Up and Down',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-area label="Label" value="#ff0000"></slab-color-area>`,
    );

    const host = page.locator('slab-color-area');
    const area = page.getByRole('slider', { name: 'Label', exact: true });

    await area.press('ArrowDown');

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      'Saturation 100%, Brightness 99%',
    );

    await expect(host).toHaveJSProperty('value', '#fc0000');

    await area.press('ArrowLeft');

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      'Saturation 99%, Brightness 99%',
    );

    await area.press('ArrowUp');
    await area.press('ArrowRight');
    await expect(host).toHaveJSProperty('value', '#ff0000');

    await area.press('PageDown');

    await expect(area).toHaveAttribute(
      'aria-valuetext',
      'Saturation 100%, Brightness 90%',
    );

    await area.press('PageUp');
    await area.press('Home');
    await expect(host).toHaveJSProperty('value', '#ffffff');

    await area.press('End');
    await expect(host).toHaveJSProperty('value', '#ff0000');

    // Keys it doesn't use are left alone.
    await expect(host).not.toDispatchEvents(
      () => area.press('a'),
      [{ type: 'input' }],
    );
  },
);

test(
  'steps the way the arrow keys point when right-to-left',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div dir="rtl">
          <slab-color-area label="Label" value="#ffffff"></slab-color-area>
        </div>`,
    );

    const slider = page.getByRole('slider', { name: 'Label', exact: true });

    await slider.press('ArrowLeft');
    await expect(slider).toHaveValue('1');

    await slider.press('ArrowRight');
    await expect(slider).toHaveValue('0');
  },
);

test(
  'cannot be stepped when disabled',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-area
          label="Label"
          value="#ff0000"
          disabled
        ></slab-color-area>`,
    );

    const host = page.locator('slab-color-area');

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
        html`<slab-color-area label="Label"></slab-color-area>
          <button>After</button>`,
    );

    const thumb = page.locator('[part~="thumb"]');

    await page.keyboard.press('Tab');
    await expect(thumb).toHaveAttribute('part', 'thumb focus-visible');

    await page.keyboard.press('Tab');
    await expect(thumb).toHaveAttribute('part', 'thumb');
  },
);
