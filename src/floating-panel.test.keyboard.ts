import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'moves by the arrow keys on its move handle, further with Shift',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-floating-panel label="Label" open x="100" y="100">
          Content
        </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');

    await page.getByRole('button', { name: 'Move' }).focus();

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [
        {
          type: 'positionchange',
          bubbles: true,
          cancelable: false,
          composed: true,
        },
      ],
    );

    await expect(host).toHaveJSProperty('x', 110);

    await page.keyboard.press('ArrowDown');
    await expect(host).toHaveJSProperty('y', 110);

    await page.keyboard.press('Shift+ArrowLeft');
    await expect(host).toHaveJSProperty('x', 60);

    await page.keyboard.press('Shift+ArrowUp');
    await expect(host).toHaveJSProperty('y', 60);

    // Not with another modifier, which is the browser's or the page's.
    await expect(host).not.toDispatchEvents(async () => {
      await page.keyboard.press('Control+ArrowRight');
      await page.keyboard.press('Alt+ArrowRight');
      await page.keyboard.press('Meta+ArrowRight');
      await page.keyboard.press('a');
    }, [{ type: 'positionchange' }]);

    await expect(host).toHaveJSProperty('x', 60);
  },
);

test(
  'resizes by the arrow keys on its resize handle',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-floating-panel::part(dialog) {
              border: 0;
              padding: 0;
            }
          </style>

          <slab-floating-panel
            height="100"
            label="Label"
            open
            width="200"
            x="100"
            y="100"
          >
            Content
          </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');

    await page.getByRole('button', { name: 'Resize' }).focus();

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [
        {
          type: 'sizechange',
          bubbles: true,
          cancelable: false,
          composed: true,
        },
      ],
    );

    await expect(host).toHaveJSProperty('width', 210);

    await page.keyboard.press('Shift+ArrowDown');
    await expect(host).toHaveJSProperty('height', 150);

    await page.keyboard.press('ArrowUp');
    await expect(host).toHaveJSProperty('height', 140);

    await page.keyboard.press('ArrowLeft');
    await expect(host).toHaveJSProperty('width', 200);

    await expect(host).not.toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [{ type: 'sizechange' }],
    );
  },
);

test(
  'grows with ArrowLeft on its resize handle in a right-to-left page',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-floating-panel::part(dialog) {
              border: 0;
              padding: 0;
            }
          </style>

          <slab-floating-panel
            dir="rtl"
            height="100"
            label="Label"
            open
            width="200"
            x="300"
            y="100"
          >
            Content
          </slab-floating-panel>`,
    );

    const host = page.locator('slab-floating-panel');

    await page.getByRole('button', { name: 'Resize' }).focus();
    await page.keyboard.press('ArrowLeft');

    await expect(host).toHaveJSProperty('width', 210);
    await expect(host).toHaveJSProperty('x', 290);
  },
);

test(
  'goes from its move handle through its content to its resize handle',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-floating-panel label="Label">
          <button type="button">Inside</button>
        </slab-floating-panel>`,
    );

    await page.locator('slab-floating-panel').evaluate((element) => {
      (element as HTMLElement & { show(): void }).show();
    });

    // Focus goes to what's slotted as it opens, as it does in a Dialog.
    await expect(page.getByRole('button', { name: 'Inside' })).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: 'Move' })).toBeFocused();

    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Resize' })).toBeFocused();
  },
);

test('closes on Escape', { tag: '@keyboard' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-floating-panel label="Label" open>
        <button type="button">Inside</button>
      </slab-floating-panel>`,
  );

  await page.getByRole('button', { name: 'Inside' }).focus();
  await page.keyboard.press('Escape');

  await expect(page.getByTestId('dialog')).toBeHidden();

  await expect(page.locator('slab-floating-panel')).toHaveJSProperty(
    'open',
    false,
  );
});
