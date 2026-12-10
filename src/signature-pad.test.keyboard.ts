import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'is reached with Tab, and so is its Clear button once signed',
  { tag: '@keyboard' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<button>Before</button>
          <slab-signature-pad label="Label"></slab-signature-pad>
          <button>After</button>`,
    );

    await page.getByRole('button', { name: 'Before' }).focus();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('application')).toBeFocused();

    // Disabled while there's nothing to clear.
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'After' })).toBeFocused();

    await setProperty(page.locator('slab-signature-pad'), 'strokes', [
      [{ x: 1, y: 1 }],
    ]);

    await page.keyboard.press('Shift+Tab');

    await expect(
      page.getByRole('button', { name: 'Clear signature' }),
    ).toBeFocused();
  },
);

test(
  'is cleared with Enter or Space on its Clear button',
  { tag: '@keyboard' },
  async ({ render, page, setProperty }) => {
    await render(
      () => html`<slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    const host = page.locator('slab-signature-pad');
    const button = page.getByRole('button', { name: 'Clear signature' });

    for (const key of ['Enter', ' ']) {
      await setProperty(host, 'strokes', [[{ x: 1, y: 1 }]]);
      await button.focus();

      await expect(host).toDispatchEvents(
        () => page.keyboard.press(key),
        [
          { type: 'input', bubbles: true, cancelable: false, composed: true },
          { type: 'change', bubbles: true, cancelable: false, composed: true },
        ],
      );

      await expect(host).toHaveJSProperty('strokes', []);

      // The button's disabled once there's nothing to clear, so focus goes to
      // the pad rather than nowhere.
      await expect(page.getByRole('application')).toBeFocused();
    }
  },
);

test(
  'is skipped by Tab when disabled',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button>Before</button>
          <slab-signature-pad label="Label" disabled></slab-signature-pad>
          <button>After</button>`,
    );

    await page.getByRole('button', { name: 'Before' }).focus();
    await page.keyboard.press('Tab');

    await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
  },
);
