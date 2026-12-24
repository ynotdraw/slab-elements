import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'moves through the swatches with the arrow keys, selecting each',
  { tag: '@keyboard' },
  async ({ browserName, render, page }) => {
    await render(
      () =>
        html`<button type="button">Before</button>
          <slab-color-swatch-picker
            label="Label"
            swatches="#ff0000 #00ff00 #0000ff"
            value="#00ff00"
          ></slab-color-swatch-picker>`,
    );

    const host = page.locator('slab-color-swatch-picker');
    const red = page.getByRole('option', { name: '#ff0000' });
    const green = page.getByRole('option', { name: '#00ff00' });
    const blue = page.getByRole('option', { name: '#0000ff' });

    // Tab lands on the selected swatch.
    await page.getByRole('button').focus();
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    await expect(green).toBeFocused();

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [
        { type: 'input', bubbles: true, cancelable: false, composed: true },
        { type: 'change', bubbles: true, cancelable: false, composed: true },
      ],
    );

    await expect(blue).toBeFocused();
    await expect(blue).toHaveAttribute('aria-selected', 'true');
    await expect(host).toHaveJSProperty('value', '#0000ff');

    await page.keyboard.press('ArrowDown');
    await expect(red).toBeFocused();

    await page.keyboard.press('End');
    await expect(blue).toBeFocused();

    await page.keyboard.press('Home');
    await expect(red).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await expect(blue).toBeFocused();

    await page.keyboard.press('ArrowUp');
    await expect(green).toBeFocused();
    await expect(host).toHaveJSProperty('value', '#00ff00');

    await page.keyboard.press('a');
    await expect(green).toBeFocused();
  },
);

test(
  'tabs to the first swatch when none is selected',
  { tag: '@keyboard' },
  async ({ browserName, render, page }) => {
    await render(
      () =>
        html`<button type="button">Before</button>
          <slab-color-swatch-picker
            label="Label"
            swatches="#ff0000 #00ff00"
          ></slab-color-swatch-picker>`,
    );

    await page.getByRole('button').focus();
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');

    await expect(page.getByRole('option', { name: '#ff0000' })).toBeFocused();

    await expect(page.locator('slab-color-swatch-picker')).toHaveJSProperty(
      'value',
      '#000000',
    );
  },
);

test(
  'cannot be changed with the keyboard when disabled',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000 #00ff00"
          value="#ff0000"
          disabled
        ></slab-color-swatch-picker>`,
    );

    const host = page.locator('slab-color-swatch-picker');

    await expect(host).not.toDispatchEvents(
      () => page.getByRole('option', { name: '#ff0000' }).press('ArrowRight'),
      [{ type: 'input' }],
    );

    await expect(host).toHaveJSProperty('value', '#ff0000');
  },
);

test(
  'leaves Alt with an arrow to the browser',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-swatch-picker
          label="Label"
          swatches="#ff0000 #00ff00"
          value="#00ff00"
        ></slab-color-swatch-picker>`,
    );

    await page.evaluate(() => {
      document.addEventListener('keydown', (event) => {
        document.body.dataset.prevented = String(event.defaultPrevented);
      });
    });

    await page.getByRole('option').nth(1).focus();
    await page.keyboard.press('Alt+ArrowLeft');

    await expect(page.locator('body')).toHaveAttribute(
      'data-prevented',
      'false',
    );

    await expect(page.locator('slab-color-swatch-picker')).toHaveJSProperty(
      'value',
      '#00ff00',
    );
  },
);
